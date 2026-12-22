import { readFile, writeFile, rename } from "node:fs/promises"
import { join } from "node:path"
import type { Team } from "@/lib/team"

const file = join(process.cwd(), "data", "team.json")
const read = async (): Promise<Team> => JSON.parse(await readFile(file, "utf8"))
let queue = Promise.resolve()
class RequestError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message)
  }
}
function fail(error: unknown) {
  return Response.json(
    {
      error:
        error instanceof RequestError
          ? error.message
          : "Could not access the team database.",
    },
    { status: error instanceof RequestError ? error.status : 500 }
  )
}
export async function GET() {
  try {
    return Response.json(await read(), {
      headers: { "Cache-Control": "no-store" },
    })
  } catch (error) {
    return fail(error)
  }
}
function apply(team: Team, body: Record<string, unknown>) {
  switch (body.action) {
    case "invite": {
      const name = typeof body.name === "string" ? body.name.trim() : ""
      const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
      const role = body.role
      if (
        !name ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        (role !== "Manager" && role !== "Employee")
      )
        throw new RequestError("Enter a name, valid email address, and role.")
      if (
        [...team.members, ...team.pendingInvites].some(
          (row) => row.email.toLowerCase() === email
        )
      )
        throw new RequestError(
          "This person is already a member or has a pending invite.",
          409
        )
      team.pendingInvites.unshift({
        id: crypto.randomUUID(),
        name,
        email,
        role,
        date: new Date().toISOString().slice(0, 10),
      })
      break
    }
    case "delete": {
      if (body.id === team.currentUserId)
        throw new RequestError("You cannot remove yourself.")
      if (!team.members.some((m) => m.id === body.id))
        throw new RequestError("Member not found.", 404)
      team.members = team.members.filter((m) => m.id !== body.id)
      break
    }
    case "respond": {
      const invite = team.otherInvites.find((i) => i.id === body.id)
      if (!invite || invite.status !== "pending")
        throw new RequestError("This invite is no longer pending.", 409)
      if (body.status !== "accepted" && body.status !== "rejected")
        throw new RequestError("Invalid response.")
      invite.status = body.status
      break
    }
    case "credits": {
      if (!Array.isArray(body.changes))
        throw new RequestError("Invalid allocations.")
      for (const change of body.changes) {
        const member = team.members.find((m) => m.id === change?.id)
        if (
          !member ||
          !Number.isSafeInteger(change.allocated) ||
          change.allocated < member.used
        )
          throw new RequestError(
            "Each allocation must be a whole number covering the member’s used credits."
          )
        member.allocated = change.allocated
      }
      break
    }
    default:
      throw new RequestError("Unknown team action.")
  }
}
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== "object" || Array.isArray(body))
    return fail(new RequestError("Invalid request."))
  const update = queue.then(async () => {
    const team = await read()
    apply(team, body)
    const temp = file + "." + crypto.randomUUID() + ".tmp"
    await writeFile(temp, JSON.stringify(team, null, 2) + "\n")
    await rename(temp, file)
    return team
  })
  queue = update.then(
    () => {},
    () => {}
  )
  try {
    return Response.json(await update)
  } catch (error) {
    return fail(error)
  }
}

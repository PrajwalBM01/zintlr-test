import { readFile, writeFile, rename } from "node:fs/promises"
import { join } from "node:path"
import type { Team } from "@/lib/team"
import {
  creditTypes,
  summarizePool,
  memberBalance,
  setMemberAllocation,
} from "@/lib/allocation"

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
      const member = team.members.find((m) => m.id === body.id)
      if (!member) throw new RequestError("Member not found.", 404)
      for (const type of creditTypes) {
        team.allocation.pools[type].formerUsed +=
          type === "Lookup/IDs"
            ? member.used
            : (member.credits?.[type]?.used ?? 0)
      }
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
    case "allocationEnabled": {
      if (typeof body.enabled !== "boolean")
        throw new RequestError("Invalid allocation setting.")
      team.allocation.enabled = body.enabled
      break
    }
    case "credits": {
      if ("unallocatedAccess" in body) {
        const actor = team.members.find(
          (member) => member.id === team.currentUserId
        )
        if (actor?.role !== "Manager")
          throw new RequestError(
            "Only managers can change unallocated credit access.",
            403
          )
        if (typeof body.unallocatedAccess !== "boolean")
          throw new RequestError("Invalid unallocated credit access setting.")
        team.allocation.unallocatedAccess = body.unallocatedAccess
      }
      const enabled = body.enabled ?? team.allocation.enabled
      if (typeof enabled !== "boolean")
        throw new RequestError("Invalid allocation setting.")
      const removals = body.removals ?? []
      if (!Array.isArray(body.changes) || !Array.isArray(removals))
        throw new RequestError("Invalid allocations.")
      if (
        !team.allocation.enabled &&
        !enabled &&
        (body.changes.length || removals.length)
      )
        throw new RequestError("Allocation editing is off.", 409)
      for (const id of removals) {
        const member = team.members.find((m) => m.id === id)
        if (!member) throw new RequestError("Member not found.", 404)
        for (const type of creditTypes)
          setMemberAllocation(member, type, memberBalance(member, type).used)
        member.removedFromAllocation = true
      }
      for (const change of body.changes) {
        const member = team.members.find((m) => m.id === change?.id)
        const type = change?.type ?? "Lookup/IDs"
        if (
          !member ||
          member.removedFromAllocation ||
          !creditTypes.includes(type) ||
          !Number.isSafeInteger(change.allocated) ||
          change.allocated < memberBalance(member, type).used
        )
          throw new RequestError(
            "Each allocation must cover used credits and be a whole number."
          )
        setMemberAllocation(member, type, change.allocated)
      }
      for (const type of creditTypes) {
        if (
          summarizePool(
            team.allocation.pools[type],
            team.members.map((m) => memberBalance(m, type))
          ).unallocated < 0
        )
          throw new RequestError(
            "Total allocations exceed the " + type + " pool."
          )
      }
      team.allocation.enabled = enabled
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

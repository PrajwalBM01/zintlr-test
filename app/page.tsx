"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Search, UserPlus, EllipsisVertical, LoaderCircle } from "lucide-react"
import type { Team } from "@/lib/team"
import { toast } from "@/components/ui/toast"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

const tabs = ["Team members", "Pending invites", "Other invites"]
const colors = [
  "bg-violet-100 text-violet-800",
  "bg-teal-100 text-teal-800",
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
]
function SearchField({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (value: string) => void
}) {
  return (
    <label className="relative block w-44 max-w-full">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => change(e.target.value)}
        className="h-9 rounded-lg border-border bg-background pl-9"
      />
    </label>
  )
}
function Headers({ labels }: { labels: string[] }) {
  return (
    <TableHeader className="bg-muted/50">
      <TableRow>
        {labels.map((label) => (
          <TableHead key={label} className="px-4 text-xs text-muted-foreground">
            {label}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  )
}
function EmptyRow({ columns }: { columns: number }) {
  return (
    <TableRow>
      <TableCell
        colSpan={columns}
        className="py-8 text-center text-muted-foreground"
      >
        No matches found.
      </TableCell>
    </TableRow>
  )
}
function matches(row: object, query: string) {
  return Object.values(row)
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase())
}
type SectionProps = {
  team: Team
  busy: boolean
  mutate: (body: Record<string, unknown>) => Promise<void>
}
const dateLabel = (date: string) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
function TeamSection({ team, busy, mutate }: SectionProps) {
  const [tab, setTab] = useState(tabs[0])
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setError("")
    try {
      await mutate({ action: "invite", ...Object.fromEntries(fields) })
      setOpen(false)
      setTab(tabs[1])
      setQuery("")
      toast.add({ type: "success", title: "Invitation added." })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add invite.")
    }
  }
  async function act(body: Record<string, unknown>, message: string) {
    try {
      await mutate(body)
      toast.add({ type: "success", title: message })
    } catch (e) {
      toast.add({
        type: "error",
        title: e instanceof Error ? e.message : "Could not update team.",
      })
    }
  }
  const groups = [team.members, team.pendingInvites]
  const peopleByTab = groups.map((people) =>
    people.filter((row) => matches(row, query))
  )
  const departments = team.otherInvites.filter(
    (row) => row.status === "pending" && matches(row, query)
  )
  return (
    <section aria-labelledby="team-heading" className="team">
      <h1
        id="team-heading"
        className="mb-5 text-3xl font-semibold tracking-tight"
      >
        Manage team
      </h1>
      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList
            aria-label="Manage team"
            className="max-w-full justify-start rounded-lg group-data-horizontal/tabs:h-9"
          >
            {tabs.map((label, index) => (
              <TabsTrigger
                key={label}
                value={label}
                className="rounded-md px-2 text-xs sm:px-3 sm:text-sm"
              >
                {label}
                <Badge className="bg-foreground/10 text-black text-xs">{(peopleByTab[index] ?? departments).length}</Badge>
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="flex flex-wrap items-center gap-2">
            <SearchField label="Search team" value={query} change={setQuery} />
            <Dialog
              open={open}
              onOpenChange={(value) => {
                if (busy) return
                setOpen(value)
                setError("")
              }}
            >
              <DialogTrigger render={<Button className="h-9 rounded-lg" />}>
                <UserPlus />
                Invite member
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>Invite member</DialogTitle>
                <form onSubmit={invite} className="grid gap-4">
                  <label className="grid gap-2">
                    Full name
                    <Input name="name" required autoComplete="name" />
                  </label>
                  <label className="grid gap-2">
                    Email address
                    <Input
                      name="email"
                      required
                      type="email"
                      autoComplete="email"
                    />
                  </label>
                  <label className="grid gap-2">
                    Role
                    <select
                      name="role"
                      defaultValue="Employee"
                      className="h-9 rounded-lg border bg-background px-2"
                    >
                      <option>Employee</option>
                      <option>Manager</option>
                    </select>
                  </label>
                  {error && (
                    <p role="alert" className="text-destructive">
                      {error}
                    </p>
                  )}
                  <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>
                      Cancel
                    </DialogClose>
                    <Button type="submit" disabled={busy} aria-busy={busy}>
                      {busy && (
                        <LoaderCircle className="animate-spin" aria-hidden />
                      )}
                      <span role="status">{busy ? "Adding…" : "Add"}</span>
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        {peopleByTab.map((rows, index) => {
          const label = tabs[index]
          const headers =
            index === 0
              ? ["Name", "Email", "Role", "Added on", "Actions"]
              : ["Name", "Email", "Role", "Invited on"]
          return (
            <TabsContent
              key={label}
              value={label}
              className="overflow-hidden rounded-xl border"
            >
              <Table aria-label={label}>
                <Headers labels={headers} />
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="px-4 py-3">
                        <div className="flex items-center gap-3 font-medium">
                          <span
                            aria-hidden
                            className={`grid size-8 place-items-center rounded-full text-xs font-semibold ${colors[groups[index].findIndex((p) => p.id === row.id) % colors.length]}`}
                          >
                            {row.name
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((word) => word[0])
                              .join("")}
                          </span>
                          {row.name}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 text-muted-foreground">
                        {row.email}
                      </TableCell>
                      <TableCell className="px-4">
                        <div className="flex items-center gap-2">
                          {row.role}
                          {row.id === team.currentUserId && (
                            <Badge className="bg-emerald-100 text-emerald-800">
                              Manager
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-4">
                        {dateLabel(row.date)}
                      </TableCell>
                      {index === 0 && (
                        <TableCell className="px-4">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              aria-label={"Actions for " + row.name}
                              render={<Button variant="ghost" size="icon-sm" />}
                            >
                              <EllipsisVertical aria-hidden="true" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>Delete</DropdownMenuItem>
                              <DropdownMenuItem>Edit</DropdownMenuItem>
                              <DropdownMenuItem>Report</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                  {!rows.length && <EmptyRow columns={headers.length} />}
                </TableBody>
              </Table>
            </TabsContent>
          )
        })}
        <TabsContent
          value={tabs[2]}
          className="overflow-hidden rounded-xl border"
        >
          <Table aria-label={tabs[2]}>
            <Headers
              labels={[
                "Team department",
                "Invited by",
                "Invited on",
                "Response",
              ]}
            />
            <TableBody>
              {departments.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="px-4 py-3 font-medium">
                    {row.department}
                  </TableCell>
                  <TableCell className="px-4">{row.invitedBy}</TableCell>
                  <TableCell className="px-4">{dateLabel(row.date)}</TableCell>
                  <TableCell className="space-x-2 px-4">
                    <Button
                      disabled={busy}
                      size="sm"
                      onClick={() =>
                        act(
                          { action: "respond", id: row.id, status: "accepted" },
                          "Invitation accepted."
                        )
                      }
                    >
                      Accept
                    </Button>
                    <Button
                      disabled={busy}
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        act(
                          { action: "respond", id: row.id, status: "rejected" },
                          "Invitation rejected."
                        )
                      }
                    >
                      Reject
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!departments.length && <EmptyRow columns={4} />}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </section>
  )
}
function CreditSection({ team, busy, mutate }: SectionProps) {
  const [query, setQuery] = useState("")
  const [edits, setEdits] = useState<Record<string, string>>({})
  const changed = team.members.filter(
    (m) => m.id in edits && edits[m.id] !== String(m.allocated)
  )
  const dirty = changed.length > 0
  async function save() {
    try {
      await mutate({
        action: "credits",
        changes: changed.map((m) => ({
          id: m.id,
          allocated: edits[m.id].trim() ? Number(edits[m.id]) : null,
        })),
      })
      setEdits({})
      toast.add({ type: "success", title: "Allocations saved." })
    } catch (e) {
      toast.add({
        type: "error",
        title: e instanceof Error ? e.message : "Could not save allocations.",
      })
    }
  }
  const visible = team.members.filter((m) => matches(m, query))
  return (
    <section aria-labelledby="credits-heading" className="border-t pt-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="credits-heading"
          className="text-2xl font-semibold tracking-tight"
        >
          Team credit allocation
        </h2>
        <SearchField
          label="Search allocations"
          value={query}
          change={setQuery}
        />
      </div>
      <div className="overflow-hidden rounded-xl border">
        <Table aria-label="Team credit allocation">
          <Headers
            labels={[
              "Member",
              "Credits used",
              "Allocated credits",
              "Remaining credits",
            ]}
          />
          <TableBody>
            {visible.map((row) => (
              <TableRow key={row.email}>
                <TableCell className="px-4 py-3 font-medium">
                  {row.name}
                </TableCell>
                <TableCell className="px-4 tabular-nums">{row.used}</TableCell>
                <TableCell className="px-4">
                  <Input
                    disabled={busy}
                    type="number"
                    step="1"
                    min={row.used}
                    aria-label={`Allocated credits for ${row.name}`}
                    className="w-28 rounded-md border-border bg-background tabular-nums"
                    value={edits[row.id] ?? String(row.allocated)}
                    onChange={(e) => {
                      setEdits({ ...edits, [row.id]: e.target.value })
                    }}
                  />
                </TableCell>
                <TableCell className="px-4 tabular-nums">
                  {(edits[row.id] ?? String(row.allocated)) !== ""
                    ? Number(edits[row.id] ?? String(row.allocated)) - row.used
                    : "—"}
                </TableCell>
              </TableRow>
            ))}
            {!visible.length && <EmptyRow columns={4} />}
          </TableBody>
        </Table>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button
          disabled={busy || !dirty}
          variant="outline"
          className="rounded-lg"
          onClick={() => {
            setEdits({})
          }}
        >
          Cancel
        </Button>
        <Button
          disabled={busy || !dirty}
          className="rounded-lg px-5"
          onClick={save}
        >
          Save
        </Button>
      </div>
    </section>
  )
}
export default function DashboardPage() {
  const [team, setTeam] = useState<Team | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/team", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error()
        const data: Team = await response.json()
        if (!controller.signal.aborted) setTeam(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load team data.")
      })
    return () => controller.abort()
  }, [attempt])
  async function mutate(body: Record<string, unknown>) {
    setBusy(true)
    try {
      const response = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Update failed.")
      setTeam(data)
    } finally {
      setBusy(false)
    }
  }
  if (!team)
    return (
      <div role="status" className="p-8">
        {error || "Loading team…"}{" "}
        {error && (
          <Button
            onClick={() => {
              setError("")
              setAttempt(attempt + 1)
            }}
          >
            Retry
          </Button>
        )}
      </div>
    )

  return (
    <div className="mx-auto grid w-full max-w-[1480px] min-w-0 gap-9 px-4 py-6 sm:px-7 lg:px-10 lg:py-10">
      <TeamSection team={team} busy={busy} mutate={mutate} />
      <CreditSection team={team} busy={busy} mutate={mutate} />
    </div>
  )
}

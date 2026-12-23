import { useState, type SubmitEvent } from "react"
import { UserPlus, EllipsisVertical, LoaderCircle } from "lucide-react"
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
import { SearchField, matches } from "./search-field"
import type { SectionProps } from "./section-props"

const tabs = ["Team members", "Pending invites", "Other invites"]

const colors = [
  "bg-violet-100 text-violet-800",
  "bg-teal-100 text-teal-800",
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
]

const dateLabel = (date: string) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })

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

export function TeamSection({ team, busy, mutate }: SectionProps) {
  const [tab, setTab] = useState(tabs[0])
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")

  async function invite(event: SubmitEvent<HTMLFormElement>) {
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
    people.filter((row) => matches(query, row.name, row.email, row.role))
  )
  const departments = team.otherInvites.filter(
    (row) =>
      row.status === "pending" && matches(query, row.department, row.invitedBy)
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
                <Badge className="bg-foreground/10 text-xs text-black">
                  {(peopleByTab[index] ?? departments).length}
                </Badge>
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
                          {index === 0 && row.role === "Manager" && (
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

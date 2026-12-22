"use client"

import { useState, type FormEvent } from "react"
import { Search, UserPlus } from "lucide-react"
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

type Person = { name: string; email: string; role: string; status: string }
function person(name: string, role = "Member", status = "Active"): Person {
  return {
    name,
    email: name.toLowerCase().replaceAll(" ", ".") + "@example.com",
    role,
    status,
  }
}
const members = [
  person("Alex Morgan", "Manager"),
  person("Maya Chen"),
  person("Noah Patel"),
  person("Sofia Reed"),
]
const pending = [
  person("Leo Park", "Member", "Pending"),
  person("Iris Wells", "Member", "Pending"),
]
const archived = [
  person("Sam Ellis", "Member", "Expired"),
  person("Ava Cruz", "Member", "Declined"),
]
const tabs = ["Team members", "Pending invites", "Other invites"]
const colors = [
  "bg-violet-100 text-violet-800",
  "bg-teal-100 text-teal-800",
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
]
const usage = [840, 625, 380, 240]
const initialCredits = ["2000", "1500", "1000", "750"]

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
function matches(row: Person, query: string) {
  return Object.values(row)
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase())
}
function TeamSection() {
  const [invites, setInvites] = useState(pending)
  const [tab, setTab] = useState(tabs[0])
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const groups = [members, invites, archived]
  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get("name")).trim()
    const email = String(data.get("email")).trim().toLowerCase()
    if (!name) {
      setError("Enter a name.")
      return
    }
    if ([...members, ...invites].some((row) => row.email === email)) {
      setError("This person is already a member or has a pending invite.")
      return
    }
    setInvites([{ name, email, role: "Member", status: "Pending" }, ...invites])
    setOpen(false)
    setQuery("")
    setTab(tabs[1])
  }
  return (
    <section aria-labelledby="team-heading">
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
            className="max-w-full rounded-lg group-data-horizontal/tabs:h-9"
          >
            {tabs.map((label) => (
              <TabsTrigger
                key={label}
                value={label}
                className="rounded-md px-2 text-xs sm:px-3 sm:text-sm"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="flex flex-wrap items-center gap-2">
            <SearchField label="Search team" value={query} change={setQuery} />
            <Dialog
              open={open}
              onOpenChange={(value) => {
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
                  {error && (
                    <p role="alert" className="text-destructive">
                      {error}
                    </p>
                  )}
                  <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>
                      Cancel
                    </DialogClose>
                    <Button type="submit">Invite member</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        {tabs.map((label, index) => {
          const rows = groups[index].filter((row) => matches(row, query))
          return (
            <TabsContent
              key={label}
              value={label}
              className="overflow-hidden rounded-xl border"
            >
              <Table aria-label={label}>
                <Headers labels={["Name", "Email address", "Role", "Status"]} />
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.email}>
                      <TableCell className="px-4 py-3">
                        <div className="flex items-center gap-3 font-medium">
                          <span
                            aria-hidden
                            className={`grid size-8 place-items-center rounded-full text-xs font-semibold ${colors[groups[index].indexOf(row) % colors.length]}`}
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
                      <TableCell className="px-4">{row.role}</TableCell>
                      <TableCell className="px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium ${["bg-emerald-100 text-emerald-800", "bg-amber-100 text-amber-800", "bg-muted text-muted-foreground"][index]}`}
                        >
                          <span className="size-1.5 rounded-full bg-current" />
                          {row.status}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!rows.length && <EmptyRow columns={4} />}
                </TableBody>
              </Table>
            </TabsContent>
          )
        })}
      </Tabs>
    </section>
  )
}
function CreditSection() {
  const [query, setQuery] = useState("")
  const [saved, setSaved] = useState(initialCredits)
  const [draft, setDraft] = useState(initialCredits)
  const [message, setMessage] = useState("")
  const dirty = draft.some((v, i) => v !== saved[i])
  function save() {
    const invalid = draft.findIndex(
      (v, i) =>
        !v.trim() || !Number.isSafeInteger(Number(v)) || Number(v) < usage[i]
    )
    if (invalid !== -1) {
      setMessage(
        "Enter a whole credit allocation of at least " +
          usage[invalid] +
          " for " +
          members[invalid].name +
          "."
      )
      return
    }
    setSaved([...draft])
    setMessage("Allocations saved.")
  }
  const visible = members
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => matches(row, query))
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
            {visible.map(({ row, index }) => (
              <TableRow key={row.email}>
                <TableCell className="px-4 py-3 font-medium">
                  {row.name}
                </TableCell>
                <TableCell className="px-4 tabular-nums">
                  {usage[index]}
                </TableCell>
                <TableCell className="px-4">
                  <Input
                    type="number"
                    step="1"
                    min={usage[index]}
                    aria-label={`Allocated credits for ${row.name}`}
                    className="w-28 rounded-md border-border bg-background tabular-nums"
                    value={draft[index]}
                    onChange={(e) => {
                      setDraft(
                        draft.map((v, i) => (i === index ? e.target.value : v))
                      )
                      setMessage("")
                    }}
                  />
                </TableCell>
                <TableCell className="px-4 tabular-nums">
                  {draft[index] !== ""
                    ? Number(draft[index]) - usage[index]
                    : "—"}
                </TableCell>
              </TableRow>
            ))}
            {!visible.length && <EmptyRow columns={4} />}
          </TableBody>
        </Table>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <p role="status" className="mr-auto text-sm text-muted-foreground">
          {message}
        </p>
        <Button
          disabled={!dirty}
          variant="outline"
          className="rounded-lg"
          onClick={() => {
            setDraft(saved)
            setMessage("")
          }}
        >
          Cancel
        </Button>
        <Button disabled={!dirty} className="rounded-lg px-5" onClick={save}>
          Save
        </Button>
      </div>
    </section>
  )
}
export default function DashboardPage() {
  return (
    <div className="mx-auto grid w-full max-w-[1480px] min-w-0 gap-9 px-4 py-6 sm:px-7 lg:px-10 lg:py-10">
      <TeamSection />
      <CreditSection />
    </div>
  )
}

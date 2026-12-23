"use client"

import { useEffect, useState, type SubmitEvent } from "react"
import { Search, UserPlus, EllipsisVertical, LoaderCircle } from "lucide-react"
import type { Member, Team } from "@/lib/team"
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
  TableFooter,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  creditTypes,
  summarizePool,
  memberBalance,
  type AllocationChange,
  type CreditType,
} from "@/lib/allocation"
import { useAllocationStore } from "@/lib/allocation-store"
import { Crown, Info, Pencil } from "lucide-react"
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
function matches(query: string, ...fields: string[]) {
  const term = query.trim().toLowerCase()
  return fields.some((field) => field.toLowerCase().includes(term))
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
function CreditSection({ team, busy, mutate }: SectionProps) {
  const [query, setQuery] = useState("")
  const draft = useAllocationStore((state) => state.enabledDraft)
  const setDraft = useAllocationStore((state) => state.setEnabledDraft)
  const enabled = draft ?? team.allocation.enabled
  const savedAccess = team.allocation.unallocatedAccess ?? false
  const accessDraft = useAllocationStore((state) => state.accessDraft)
  const setAccessDraft = useAllocationStore((state) => state.setAccessDraft)
  const isManager = team.members.some(
    (member) => member.id === team.currentUserId && member.role === "Manager"
  )
  const access = isManager ? (accessDraft ?? savedAccess) : savedAccess
  const [staged, setStaged] = useState<Record<string, AllocationChange>>({})
  const [inputs, setInputs] = useState<Record<string, string>>({})
  const [removals, setRemovals] = useState<string[]>([])
  const keyFor = (id: string, type: CreditType) => id + ":" + type
  const changes = Object.values(staged).filter((change) => {
    const member = team.members.find((m) => m.id === change.id)
    return (
      member &&
      !removals.includes(member.id) &&
      memberBalance(member, change.type).allocated !== change.allocated
    )
  })
  const editing = Object.keys(inputs).length > 0
  const dirty =
    access !== savedAccess ||
    enabled !== team.allocation.enabled ||
    changes.length > 0 ||
    removals.length > 0
  const locked = busy || !enabled
  const visible = team.members.filter(
    (m) =>
      !m.removedFromAllocation &&
      !removals.includes(m.id) &&
      matches(query, m.name, m.email, m.role)
  )
  function stagedBalance(member: Member, type: CreditType) {
    const balance = memberBalance(member, type)
    if (removals.includes(member.id))
      return { ...balance, allocated: balance.used }
    return {
      ...balance,
      allocated:
        staged[keyFor(member.id, type)]?.allocated ?? balance.allocated,
    }
  }
  function parseLeft(raw: string) {
    const number = Number(raw)
    return /^\d+$/.test(raw) && Number.isSafeInteger(number) ? number : null
  }
  const hasUnsavedChanges =
    dirty ||
    (editing &&
      team.members.some((member) =>
        creditTypes.some((type) => {
          const raw = inputs[keyFor(member.id, type)]
          if (raw === undefined) return false
          const { allocated, used } = stagedBalance(member, type)
          return parseLeft(raw) !== allocated - used
        })
      ))
  useEffect(() => {
    if (!hasUnsavedChanges) return
    function confirmExit(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener("beforeunload", confirmExit)
    return () => window.removeEventListener("beforeunload", confirmExit)
  }, [hasUnsavedChanges])
  const stagedTotals = creditTypes.map((type) =>
    summarizePool(
      team.allocation.pools[type],
      team.members.map((m) => stagedBalance(m, type))
    )
  )
  const previews = creditTypes.map((type) =>
    summarizePool(
      team.allocation.pools[type],
      team.members.map((member) => {
        const balance = stagedBalance(member, type)
        const raw = inputs[keyFor(member.id, type)]
        const left = raw === undefined ? null : parseLeft(raw)
        return left === null
          ? balance
          : { ...balance, allocated: balance.used + left }
      })
    )
  )
  // An invalid proposal stays in the editor; the pool displays its last staged balance.
  const totals = previews.map((preview, i) =>
    preview.unallocated < 0 ? stagedTotals[i] : preview
  )
  function closeCell(key: string) {
    setInputs((previous) => {
      const next = { ...previous }
      delete next[key]
      return next
    })
  }
  function clearDraft() {
    setAccessDraft(null)
    setInputs({})
    setStaged({})
    setRemovals([])
    setDraft(null)
  }
  function resetMember(member: Member, remove: boolean) {
    const next = { ...staged },
      remaining = { ...inputs }
    for (const type of creditTypes) {
      const key = keyFor(member.id, type)
      delete remaining[key]
      next[key] = {
        id: member.id,
        type,
        allocated: memberBalance(member, type).used,
      }
    }
    setStaged(next)
    setInputs(remaining)
    if (remove) setRemovals([...removals, member.id])
  }
  function memberCell(member: Member, type: CreditType, index: number) {
    const key = keyFor(member.id, type)
    const balance = stagedBalance(member, type)
    const raw = inputs[key]
    const label = member.name + " · " + type
    const previewLeft = raw === undefined ? null : parseLeft(raw)
    const personalLeft =
      previewLeft !== null && previews[index].unallocated >= 0
        ? previewLeft
        : balance.allocated - balance.used
    const shared = access ? totals[index].unallocated : 0
    const usable = (personalLeft + shared).toLocaleString("en-US")
    const creditsLeft = (
      <Tooltip>
        <TooltipTrigger className="block cursor-help text-xs text-muted-foreground underline decoration-dotted underline-offset-2">
          Credits Left: {usable}
        </TooltipTrigger>
        <TooltipContent>
          {personalLeft.toLocaleString("en-US")} personal credits left
          {access
            ? " + " + shared.toLocaleString("en-US") + " shared credits"
            : ""}
          . {member.name} can use {usable} {type} credits.
        </TooltipContent>
      </Tooltip>
    )
    if (raw === undefined)
      return (
        <TableCell
          key={type}
          className="group/credit-cell px-4 py-3 text-right"
        >
          <div className="flex items-center justify-end gap-1 font-semibold tabular-nums">
            {balance.allocated.toLocaleString("en-US")}
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={locked}
              aria-label={"Edit " + label}
              className="opacity-0 group-hover/credit-cell:opacity-100 focus-visible:opacity-100 disabled:invisible [@media(hover:none)]:opacity-100"
              onClick={() =>
                setInputs({
                  ...inputs,
                  [key]: String(balance.allocated - balance.used),
                })
              }
            >
              <Pencil className="size-3.5" />
            </Button>
          </div>
          <span className="text-xs text-muted-foreground">
            Credits Used: {balance.used.toLocaleString("en-US")}
          </span>
          <div className="mt-1 flex justify-end">{creditsLeft}</div>
        </TableCell>
      )
    const left = parseLeft(raw)
    const maxLeft =
      balance.allocated - balance.used + stagedTotals[index].unallocated
    const error =
      left === null
        ? "Enter a whole number of 0 or more."
        : left > maxLeft
          ? "Maximum left: " + maxLeft + "."
          : previews[index].unallocated < 0
            ? "Pending edits exceed this pool."
            : ""
    return (
      <TableCell key={type} className="min-w-40 px-3 py-3">
        <fieldset disabled={locked} className="grid gap-1.5">
          <span className="text-xs text-muted-foreground">
            USED: {balance.used}
          </span>
          <label className="flex items-center justify-between gap-2 text-xs font-medium">
            LEFT
            <Input
              autoFocus
              aria-label={"Credits left for " + label}
              aria-invalid={Boolean(error)}
              type="text"
              inputMode="numeric"
              value={raw}
              onChange={(e) => {
                const value = e.target.value
                if (/^\d*$/.test(value)) {
                  setInputs((previous) => ({ ...previous, [key]: value }))
                }
              }}
              className="w-20 rounded-md border-border"
            />
          </label>
          {error && (
            <span
              role="alert"
              className="max-w-36 text-xs whitespace-normal text-destructive"
            >
              {error}
            </span>
          )}
          {creditsLeft}
          <div className="flex justify-end gap-1">
            <Button
              size="xs"
              variant="outline"
              aria-label={"Cancel edit for " + label}
              onClick={() => closeCell(key)}
            >
              Cancel
            </Button>
            <Button
              size="xs"
              disabled={Boolean(error)}
              aria-label={"Save edit for " + label}
              onClick={() => {
                if (left !== null && !error) {
                  setStaged({
                    ...staged,
                    [key]: {
                      id: member.id,
                      type,
                      allocated: balance.used + left,
                    },
                  })
                  closeCell(key)
                }
              }}
            >
              Save
            </Button>
          </div>
        </fieldset>
      </TableCell>
    )
  }
  async function save() {
    try {
      const payload = {
        action: "credits",
        enabled,
        changes,
        removals,
        ...(access !== savedAccess && { unallocatedAccess: access }),
      }
      await mutate(payload)
      console.info("Saved allocations", payload)
      clearDraft()
      toast.add({ type: "success", title: "Allocation settings saved." })
    } catch (e) {
      toast.add({
        type: "error",
        title: e instanceof Error ? e.message : "Could not save settings.",
      })
    }
  }
  function totalRow(
    label: string,
    key: keyof ReturnType<typeof summarizePool>,
    tone = "",
    info = false
  ) {
    return (
      <TableRow className={tone}>
        <th
          scope="row"
          className="px-4 py-3 text-left font-medium whitespace-nowrap"
        >
          <span className="inline-flex items-center gap-2">
            {label}
            {info && (
              <Tooltip>
                <TooltipTrigger
                  aria-label="About credits used by former members"
                  className="rounded focus-visible:ring-2"
                >
                  <Info aria-hidden className="size-4" />
                </TooltipTrigger>
                <TooltipContent>
                  Credits spent by members before they left the team still count
                  toward consumption and cannot be allocated again.
                </TooltipContent>
              </Tooltip>
            )}
          </span>
        </th>
        {totals.map((pool, index) => (
          <TableCell
            key={creditTypes[index]}
            className="px-4 text-right tabular-nums"
          >
            {pool[key].toLocaleString("en-US")}
          </TableCell>
        ))}
      </TableRow>
    )
  }
  return (
    <section
      aria-labelledby="credits-heading"
      className="min-w-0 border-t pt-8"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2
            id="credits-heading"
            className="text-2xl font-semibold tracking-tight"
          >
            Team credit allocation
          </h2>
          <Switch
            checked={enabled}
            onCheckedChange={setDraft}
            disabled={busy || editing}
            aria-label="Enable credit allocation editing"
          />
        </div>
        <SearchField
          label="Search allocations"
          value={query}
          change={setQuery}
        />
      </div>
      <div
        className={
          "overflow-hidden rounded-xl border [&_[data-slot=table-container]]:max-h-[28rem] " +
          (enabled ? "" : "bg-muted/40 opacity-65")
        }
      >
        <Table aria-label="Team credit allocation" className="min-w-[58rem]">
          <TableHeader className="sticky top-0 z-10 bg-background">
            <TableRow className="bg-muted">
              <TableHead scope="col" className="px-4">
                Name
              </TableHead>
              {creditTypes.map((type) => (
                <TableHead scope="col" key={type} className="px-4 text-right">
                  {type}
                </TableHead>
              ))}
            </TableRow>
            {totalRow("Credits Purchased", "purchased")}
            {totalRow(
              "Credits Consumed",
              "consumed",
              "text-red-700 dark:text-red-400"
            )}
            {totalRow(
              "Credits Remaining",
              "remaining",
              "text-emerald-700 dark:text-emerald-400"
            )}
          </TableHeader>
          <TableBody>
            {visible.map((member) => (
              <TableRow key={member.id}>
                <th scope="row" className="min-w-52 px-4 py-3 text-left">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 font-medium">
                        {member.name}
                        {member.role === "Manager" && (
                          <Crown
                            role="img"
                            aria-label="Manager"
                            className="size-4 text-amber-600"
                          />
                        )}
                      </div>
                      <div className="mt-1 text-xs font-normal text-muted-foreground">
                        {member.email}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        disabled={locked}
                        aria-label={"Allocation actions for " + member.name}
                        render={<Button variant="ghost" size="icon-sm" />}
                      >
                        <EllipsisVertical />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => resetMember(member, false)}
                        >
                          Reset allocation
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => resetMember(member, true)}
                        >
                          Remove from allocation
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </th>
                {creditTypes.map((type, i) => memberCell(member, type, i))}
              </TableRow>
            ))}
            {!visible.length && (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground"
                >
                  {query.trim()
                    ? "No members match “" + query.trim() + "”."
                    : "No member allocations to display."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <TableFooter className="sticky bottom-0 bg-muted">
            {totalRow("Used by Former Members", "formerUsed", "", true)}
            {totalRow("Unallocated", "unallocated")}
          </TableFooter>
        </Table>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-xl border bg-muted/50 px-4 py-3">
        <Info aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <div className="flex-1">
          <label htmlFor="unallocated-access" className="text-sm font-medium">
            Unallocated credits access
          </label>
          <p
            id="unallocated-access-description"
            className="text-sm text-muted-foreground"
          >
            {access
              ? "Unallocated credits can be used by anyone in the team after they exhaust their allocated credits."
              : "Unallocated credits are unavailable to the team. Each member can use only their own allocated credits."}
          </p>
        </div>
        <Switch
          id="unallocated-access"
          aria-describedby="unallocated-access-description"
          checked={access}
          onCheckedChange={setAccessDraft}
          disabled={busy || !isManager}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <p
          role="status"
          className="mr-auto text-sm text-amber-800 empty:hidden dark:text-amber-300"
        >
          {hasUnsavedChanges &&
            "You have unsaved changes. Save them before you leave."}
        </p>
        <Button
          disabled={busy || (!dirty && !editing)}
          variant="outline"
          className="rounded-lg"
          onClick={clearDraft}
        >
          Cancel
        </Button>
        <Button
          disabled={busy || !dirty || editing}
          className="rounded-lg px-5"
          onClick={save}
        >
          Save
        </Button>
      </div>
    </section>
  )
}
function DashboardSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto grid w-full max-w-[1480px] gap-9 px-4 py-6 sm:px-7 lg:px-10 lg:py-10"
    >
      <span className="sr-only">Loading team and credit allocations…</span>
      {[3, 6].map((columns) => (
        <div key={columns} aria-hidden="true" className="space-y-5">
          <Skeleton className="h-8 w-52" />
          <div className="flex flex-wrap justify-between gap-3">
            <Skeleton className="h-9 w-60 max-w-full" />
            <Skeleton className="h-9 w-40" />
          </div>
          <div className="divide-y overflow-hidden rounded-xl border">
            <Skeleton className="h-10 rounded-none" />
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-4 px-4 py-5">
                {Array.from({ length: columns }, (_, i) => (
                  <Skeleton key={i} className="h-4 flex-1" />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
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
  if (!team && !error) return <DashboardSkeleton />
  if (!team)
    return (
      <div role="status" className="p-8">
        {error}{" "}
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

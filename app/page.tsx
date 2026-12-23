"use client"

import { useEffect, useState } from "react"
import type { Team } from "@/lib/team"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TeamSection } from "@/components/dashboard/team-section"
import { CreditSection } from "@/components/dashboard/credit-section"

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

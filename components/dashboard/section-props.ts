import type { Team } from "@/lib/team"

export type SectionProps = {
  team: Team
  busy: boolean
  mutate: (body: Record<string, unknown>) => Promise<void>
}

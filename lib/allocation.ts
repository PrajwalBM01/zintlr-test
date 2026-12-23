import type { Member } from "./team"

export const creditTypes = [
  "Lookup/IDs",
  "Personality",
  "Domain Search",
  "Local Search",
  "Number of Lists",
  "No. of Tag Types",
] as const
export type CreditType = (typeof creditTypes)[number]
export type Balance = { allocated: number; used: number }
export type CreditPool = { purchased: number; formerUsed: number }
export type AllocationSettings = {
  enabled: boolean
  unallocatedAccess?: boolean
  pools: Record<CreditType, CreditPool>
}

export function summarizePool(pool: CreditPool, balances: Balance[]) {
  const consumed =
    pool.formerUsed + balances.reduce((sum, entry) => sum + entry.used, 0)
  const allocated = balances.reduce((sum, entry) => sum + entry.allocated, 0)
  return {
    purchased: pool.purchased,
    consumed,
    remaining: pool.purchased - consumed,
    formerUsed: pool.formerUsed,
    unallocated: pool.purchased - allocated - pool.formerUsed,
  }
}

export function memberBalance(member: Member, type: CreditType): Balance {
  if (type === "Lookup/IDs")
    return { allocated: member.allocated, used: member.used }
  return member.credits?.[type] ?? { allocated: 0, used: 0 }
}

export function setMemberAllocation(
  member: Member,
  type: CreditType,
  allocated: number
) {
  if (type === "Lookup/IDs") member.allocated = allocated
  else {
    member.credits ??= {}
    member.credits[type] = { used: memberBalance(member, type).used, allocated }
  }
}

export type AllocationChange = {
  id: string
  type: CreditType
  allocated: number
}

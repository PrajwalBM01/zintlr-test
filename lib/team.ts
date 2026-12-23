import type { AllocationSettings, Balance, CreditType } from "./allocation"
export type Person = {
  id: string
  name: string
  email: string
  role: "Manager" | "Employee"
  date: string
}
export type Member = Person &
  Balance & {
    removedFromAllocation?: boolean
    credits?: Partial<Record<Exclude<CreditType, "Lookup/IDs">, Balance>>
  }
export type DepartmentInvite = {
  id: string
  department: string
  invitedBy: string
  date: string
  status: "pending" | "accepted" | "rejected"
}
export type Team = {
  allocation: AllocationSettings
  currentUserId: string
  members: Member[]
  pendingInvites: Person[]
  otherInvites: DepartmentInvite[]
}

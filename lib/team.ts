export type Person = {
  id: string
  name: string
  email: string
  role: "Manager" | "Employee"
  date: string
}
export type Member = Person & { used: number; allocated: number }
export type DepartmentInvite = {
  id: string
  department: string
  invitedBy: string
  date: string
  status: "pending" | "accepted" | "rejected"
}
export type Team = {
  currentUserId: string
  members: Member[]
  pendingInvites: Person[]
  otherInvites: DepartmentInvite[]
}

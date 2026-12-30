export interface EmployeeInput {
  name: string
  receives_vt: boolean
  default_amount: number | null
  active: boolean
  needs_default_review: boolean
}

export interface Employee extends EmployeeInput {
  id: string
  created_at: string
  updated_at: string
}

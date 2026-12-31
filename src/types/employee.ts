import type { CompanyId } from "./company";

export interface Employee {
  id: string;
  company_id: CompanyId;
  name: string;
  receives_vt: boolean;
  default_amount: number | null;
  active: boolean;
  needs_default_review: boolean;
  created_at: string;
  updated_at: string;
}

export type EmployeeInput = Pick<
  Employee,
  | "name"
  | "receives_vt"
  | "default_amount"
  | "active"
  | "needs_default_review"
>;
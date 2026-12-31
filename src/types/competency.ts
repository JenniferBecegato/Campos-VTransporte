import type { CompanyId } from "./company";

export interface Competency {
  from_previous_month?: boolean;
  id: string;
  company_id: CompanyId;
  month: number;
  year: number;
}

export interface MonthlyEntry {
  id: string;
  company_id: CompanyId;
  competency_id: string;
  employee_id: string;
  amount: number | null;
  status: string | null;
  removed: boolean;
  created_at: string;
  updated_at: string;
}

export interface StatusOption {
  id: string;
  label: string;
  active: boolean;
  sort_order: number;
}

export type MonthlyEntryPatch = Partial<
  Pick<MonthlyEntry, "amount" | "status" | "removed">
>;

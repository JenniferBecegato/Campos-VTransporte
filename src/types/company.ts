export type CompanyId = 1 | 2;

export const COMPANIES = [
  {
    id: 1,
    name: "Orlando",
  },
  {
    id: 2,
    name: "Drug Store",
  },
] as const;

export const COMPANY_NAMES: Record<CompanyId, string> = {
  1: "Orlando",
  2: "Drug Store",
};
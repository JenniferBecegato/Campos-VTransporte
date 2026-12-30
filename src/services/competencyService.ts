import { supabase } from '../lib/supabase'

import type {
  Competency,
  MonthlyEntry,
  MonthlyEntryPatch,
  StatusOption
} from '../types/competency'

import type { Employee } from '../types/employee'

export async function listCompetencies(): Promise<Competency[]> {

  const { data, error } = await supabase
    .from('competencies')
    .select('id, month, year')
    .order('year', { ascending: false })
    .order('month', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as Competency[]

}

export async function createCompetency(
  month: number,
  year: number,
  sourceId: string | null
): Promise<Competency> {

  const { data, error } = await supabase
    .rpc('create_competency', {
      p_month: month,
      p_year: year,
      p_source_id: sourceId
    })

  if (error) {

    if (error.code === '23505') {
      throw new Error('Essa competência já existe.')
    }

    throw new Error(error.message)

  }

  return {
    id: data as string,
    month,
    year
  }

}

export async function listMonthlyEntries(
  competencyId: string
): Promise<MonthlyEntry[]> {

  const { data, error } = await supabase
    .from('monthly_entries')
    .select('*')
    .eq('competency_id', competencyId)

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as MonthlyEntry[]

}

export async function updateMonthlyEntry(
  id: string,
  patch: MonthlyEntryPatch
): Promise<MonthlyEntry> {

  const { data, error } = await supabase
    .from('monthly_entries')
    .update(patch)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as MonthlyEntry

}

export async function addEmployeeToCompetency(
  competencyId: string,
  employee: Employee
): Promise<MonthlyEntry> {

  const { data, error } = await supabase
    .from('monthly_entries')
    .insert({
      competency_id: competencyId,
      employee_id: employee.id,
      amount: employee.default_amount,
      status: null,
      removed: false
    })
    .select()
    .single()

  if (error) {

    if (error.code === '23505') {
      throw new Error(
        'Este funcionário já possui um lançamento nesta competência. Atualize a página.'
      )
    }

    throw new Error(error.message)

  }

  return data as MonthlyEntry

}

export async function listStatusOptions(): Promise<StatusOption[]> {

  const { data, error } = await supabase
    .from('status_options')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as StatusOption[]

}

export async function createStatusOption(
  label: string,
  sortOrder: number
): Promise<StatusOption> {

  const { data, error } = await supabase
    .from('status_options')
    .insert({
      label,
      active: true,
      sort_order: sortOrder
    })
    .select()
    .single()

  if (error) {

    if (error.code === '23505') {
      throw new Error('Essa situação já está cadastrada.')
    }

    throw new Error(error.message)

  }

  return data as StatusOption

}

export async function setStatusOptionActive(
  id: string,
  active: boolean
): Promise<StatusOption> {

  const { data, error } = await supabase
    .from('status_options')
    .update({ active })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as StatusOption

}

export async function getCompanyName(): Promise<string> {

  const { data, error } = await supabase
    .from('settings')
    .select('company_name')
    .eq('id', 1)
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data.company_name

}
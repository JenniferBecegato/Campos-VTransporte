import { supabase } from '../lib/supabase'

import type {
  Competency,
  MonthlyEntry,
  MonthlyEntryPatch,
  StatusOption
} from '../types/competency'

import type { Employee } from '../types/employee'
import type { CompanyId } from '../types/company'

export async function listCompetencies(
  companyId: CompanyId = 1
): Promise<Competency[]> {

  const { data, error } = await supabase
    .from('competencies')
    .select('*')
    .eq('company_id', companyId)
    .order('year', { ascending: false })
    .order('month', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []).map(item => ({
    ...item,
    from_previous_month: item.from_previous_month || isLocalCopy(item.id)
  }))

}

// Compatibilidade com projetos que ainda não aplicaram a migração de seleção mensal.
function isLocalCopy(id: string) {
  try {
    return localStorage.getItem('competency-copy:' + id) === '1'
  } catch {
    return false
  }
}

async function prepareCopy(month: number, year: number, sourceId: string, companyId: CompanyId) {
  const params = { p_month: month, p_year: year, p_source_id: sourceId, p_company_id: companyId }
  const result = await supabase.rpc('prepare_competency', params)
  if (result.error?.code !== 'PGRST202') return result

  const copy = await supabase.rpc('create_competency', params)
  if (copy.error) return copy
  const { error } = await supabase.from('monthly_entries')
    .update({ removed: true })
    .eq('competency_id', copy.data)
    .eq('company_id', companyId)
  if (error) {
    throw new Error('O mês foi criado, mas não foi possível desmarcar os lançamentos. Confira o Histórico antes de exportar.')
  }
  try {
    localStorage.setItem('competency-copy:' + copy.data, '1')
  } catch {
    // A lista permanece disponível na sessão atual.
  }
  return copy
}

export async function createCompetency(
  month: number,
  year: number,
  sourceId: string | null,
  companyId: CompanyId = 1
): Promise<Competency> {

  // A rotina de cópia inclui lançamentos automaticamente. A seleção manual começa vazia.
  const { data, error } = sourceId === null
    ? await supabase.from('competencies')
        .insert({ month, year, company_id: companyId })
        .select('id')
        .single()
    : await prepareCopy(month, year, sourceId, companyId)

  if (error) {

    if (error.code === '23505') {
      throw new Error(
        'Essa competência já existe para esta empresa.'
      )
    }

    throw new Error(error.message)

  }

  return {
    id: sourceId === null ? data.id : data,
    from_previous_month: sourceId !== null,
    company_id: companyId,
    month,
    year
  }

}

export async function listMonthlyEntries(
  competencyId: string,
  companyId: CompanyId = 1
): Promise<MonthlyEntry[]> {

  const { data, error } = await supabase
    .from('monthly_entries')
    .select('*')
    .eq('competency_id', competencyId)
    .eq('company_id', companyId)

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as MonthlyEntry[]

}

export async function updateMonthlyEntry(
  id: string,
  patch: MonthlyEntryPatch,
  companyId: CompanyId = 1
): Promise<MonthlyEntry> {

  const { data, error } = await supabase
    .from('monthly_entries')
    .update(patch)
    .eq('id', id)
    .eq('company_id', companyId)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as MonthlyEntry

}

export async function addEmployeeToCompetency(
  competencyId: string,
  employee: Employee,
  companyId: CompanyId = 1,
  status: string | null = null
): Promise<MonthlyEntry> {

  if (employee.company_id !== companyId) {
    throw new Error(
      'Este funcionário pertence a outra empresa.'
    )
  }

  const { data, error } = await supabase
    .from('monthly_entries')
    .insert({
      competency_id: competencyId,
      employee_id: employee.id,
      company_id: companyId,
      amount: employee.default_amount,
      status,
      removed: false
    })
    .select()
    .single()

  if (error) {

    if (error.code === '23505') {
      throw new Error(
        'Este funcionário já possui um lançamento nesta competência.'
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

  const options = (data ?? []) as StatusOption[]
  const missing = ['Licença'].filter(label =>
    !options.some(item => item.label.trim().toLowerCase() === label.toLowerCase())
  )
  if (!missing.length) return options

  const order = Math.max(0, ...options.map(item => item.sort_order))
  const result = await supabase.from('status_options').upsert(
    missing.map((label, index) => ({ label, active: true, sort_order: order + index + 1 })),
    { onConflict: 'label', ignoreDuplicates: true }
  )
  if (result.error) throw new Error(result.error.message)
  const refreshed = await supabase.from('status_options').select('*').order('sort_order')
  if (refreshed.error) throw new Error(refreshed.error.message)
  return refreshed.data as StatusOption[]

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

// A ordem negativa distingue remoções das antigas caixas desmarcadas.
export async function setStatusArchived(option: StatusOption, archived: boolean): Promise<StatusOption> {
  const { data, error } = await supabase
    .from('status_options')
    .update({ active: !archived, sort_order: -option.sort_order - 1 })
    .eq('id', option.id)
    .select()
    .single()

  if (error) throw new Error('Não foi possível atualizar a situação. Tente novamente.')
  return data as StatusOption
}

export async function getCompanyName(
  companyId: CompanyId = 1
): Promise<string> {

  const { data, error } = await supabase
    .from('settings')
    .select('company_name')
    .eq('id', companyId)
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data.company_name

}

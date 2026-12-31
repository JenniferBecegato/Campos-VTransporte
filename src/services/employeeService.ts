import { supabase } from '../lib/supabase'

import type {
  Employee,
  EmployeeInput
} from '../types/employee'

import type { CompanyId } from '../types/company'

export async function listEmployees(
  companyId: CompanyId = 1
): Promise<Employee[]> {

  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .eq('company_id', companyId)
    .order('name', { ascending: true })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as Employee[]

}

export async function deleteEmployee(id: string, companyId: CompanyId) {
  const { error } = await supabase
    .from('employees')
    .delete()
    .eq('company_id', companyId)
    .eq('id', id)
    .select('id')
    .single()

  if (error?.code === '23503') {
    throw new Error('Este funcionário tem lançamentos vinculados. Para preservar o histórico, inative o cadastro.')
  }
  if (error?.code === '42501') {
    throw new Error('O banco de dados negou a permissão para excluir este cadastro (42501).')
  }
  if (error?.code === 'PGRST116') {
    throw new Error('Cadastro não encontrado ou sem acesso para exclusão. Atualize a lista.')
  }
  if (error) {
    throw new Error(`Não foi possível confirmar a exclusão (${error.code || 'falha de conexão'}). Atualize a lista antes de tentar novamente.`)
  }
}

export async function createEmployee(
  employee: EmployeeInput,
  companyId: CompanyId = 1
): Promise<Employee> {

  const { data, error } = await supabase
    .from('employees')
    .insert({
      ...employee,
      company_id: companyId
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Employee

}

export async function updateEmployee(
  id: string,
  employee: EmployeeInput,
  companyId: CompanyId = 1
): Promise<Employee> {

  const { data, error } = await supabase
    .from('employees')
    .update(employee)
    .eq('id', id)
    .eq('company_id', companyId)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Employee

}

export async function setEmployeeActive(
  id: string,
  active: boolean,
  companyId: CompanyId = 1
): Promise<Employee> {

  const { data, error } = await supabase
    .from('employees')
    .update({ active })
    .eq('id', id)
    .eq('company_id', companyId)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Employee

}

export async function confirmEmployeeDefault(
  id: string,
  companyId: CompanyId = 1
): Promise<Employee> {

  const { data, error } = await supabase
    .from('employees')
    .update({ needs_default_review: false })
    .eq('id', id)
    .eq('company_id', companyId)
    .not('default_amount', 'is', null)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Employee

}

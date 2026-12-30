import { supabase } from '../lib/supabase'

import type {
  Employee,
  EmployeeInput
} from '../types/employee'

export async function listEmployees(): Promise<Employee[]> {

  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as Employee[]

}

export async function createEmployee(
  employee: EmployeeInput
): Promise<Employee> {

  const { data, error } = await supabase
    .from('employees')
    .insert(employee)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Employee

}

export async function updateEmployee(
  id: string,
  employee: EmployeeInput
): Promise<Employee> {

  const { data, error } = await supabase
    .from('employees')
    .update(employee)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Employee

}

export async function setEmployeeActive(
  id: string,
  active: boolean
): Promise<Employee> {

  const { data, error } = await supabase
    .from('employees')
    .update({ active })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Employee

}

export async function confirmEmployeeDefault(
  id: string
): Promise<Employee> {

  const { data, error } = await supabase
    .from('employees')
    .update({ needs_default_review: false })
    .eq('id', id)
    .not('default_amount', 'is', null)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Employee

}
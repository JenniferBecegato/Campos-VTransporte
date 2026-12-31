import {
  supabase
} from '../lib/supabase'

import type {
  Employee
} from '../types/employee'

import type {
  CompanyId
} from '../types/company'

import type {
  MonthlyEntry
} from '../types/competency'

export async function includeEmployeeInMonth(

  competencyId: string,

  employee: Employee,

  companyId: CompanyId,

  amount: number | null,

  status: string | null

): Promise<MonthlyEntry> {

  /*
   * Impedir inclusão de funcionários
   * pertencentes a outra empresa.
   */

  if (employee.company_id !== companyId) {

    throw new Error(

      'O funcionário pertence a outra empresa.'

    )

  }

  /*
   * Para novas inclusões pelo cadastro,
   * o funcionário precisa estar elegível.
   */

  if (!employee.active || !employee.receives_vt) {

    throw new Error(

      'O funcionário não está ativo ou não recebe vale-transporte.'

    )

  }

  /*
   * Validar valor, mantendo null como permitido.
   */

  if (

    amount !== null &&

    !Number.isFinite(amount)

  ) {

    throw new Error(

      'Informe um valor válido.'

    )

  }

  /*
   * Incluir no mês com o valor e situação
   * escolhidos, sem alterar o cadastro.
   */

  const { data, error } = await supabase

    .from('monthly_entries')

    .insert({

      competency_id: competencyId,

      employee_id: employee.id,

      company_id: companyId,

      amount,

      status,

      removed: false

    })

    .select('*')

    .single()

  if (error) {

    throw new Error(error.message)

  }

  return data as MonthlyEntry

}
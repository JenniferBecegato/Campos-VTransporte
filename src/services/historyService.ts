import { supabase } from '../lib/supabase'

import type { CompanyId } from '../types/company'
import type { Competency } from '../types/competency'

export interface CompetencyHistoryItem
  extends Competency {

  total: number

  people_count: number

}

interface HistoryDatabaseRow {

  id: string

  company_id: CompanyId

  month: number

  year: number

  total: number | string

  people_count: number | string

}

/*
 * Listar as competências e seus totais.
 */

export async function listCompetencyHistory(

  companyId: CompanyId

): Promise<CompetencyHistoryItem[]> {

  const { data, error } = await supabase.rpc(

    'list_competency_history',

    {
      p_company_id: companyId
    }

  )

  if (error) {
    throw new Error(error.message)
  }

  const rows =
    (data ?? []) as HistoryDatabaseRow[]

  if (

    rows.some(
      row => row.company_id !== companyId
    )

  ) {

    throw new Error(
      'Foram retornadas competências de outra empresa.'
    )

  }

  return rows.map(row => ({

    id: row.id,

    company_id: row.company_id,

    month: row.month,

    year: row.year,

    total: Number(row.total),

    people_count: Number(row.people_count)

  }))

}

/*
 * Excluir uma competência.
 *
 * Os lançamentos serão excluídos pela
 * regra ON DELETE CASCADE do banco.
 *
 * O cadastro de funcionários não é alterado.
 */

export async function deleteCompetency(

  competencyId: string,

  companyId: CompanyId

): Promise<void> {

  const { data, error } = await supabase

    .from('competencies')

    .delete()

    .eq('id', competencyId)

    .eq('company_id', companyId)

    .select('id')

    .maybeSingle()

  if (error) {

    throw new Error(error.message)

  }

  if (!data) {

    throw new Error(

      'A competência não foi encontrada ou você não possui permissão para excluí-la.'

    )

  }

}
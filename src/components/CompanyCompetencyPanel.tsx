import { useState } from 'react'

import {

  Building2,
  Plus,
  List,
  CheckCircle2,
  Download

} from 'lucide-react'

import type {
  CompanyId
} from '../types/company'

import type {
  Competency
} from '../types/competency'

import {
  competencyLabel
} from '../utils/competency'

import {
  formatBRL
} from '../utils/money'

import {
  exportCompetencyExcel
} from '../services/excelService'

interface CompanyCompetencyPanelProps {

  companyId: CompanyId

  companyName: string

  competencies: Competency[]

  selectedId: string

  total: number

  count: number

  active: boolean

  loading?: boolean

  error?: boolean

  onSelect: (id: string) => void

  onActivate: () => void

  onCreate: () => void

}

export default function CompanyCompetencyPanel({

  companyId,
  companyName,
  competencies,
  selectedId,
  total,
  count,
  active,
  loading = false,
  error = false,
  onSelect,
  onActivate,
  onCreate

}: CompanyCompetencyPanelProps) {

  const [exporting, setExporting] =
    useState(false)

  const [exportError, setExportError] =
    useState('')

  const isDrugStore =
    companyId === 2

  const panelColor =
    isDrugStore

      ? 'bg-[#c5a15c] text-[#1c3749]'

      : 'bg-[#1c3749] text-white'

  const buttonColor =
    isDrugStore

      ? 'border-[#947440] hover:bg-black/10'

      : 'border-white/40 hover:bg-white/10'

  const activeButtonColor =
    isDrugStore

      ? 'bg-[#1c3749] text-white border-[#1c3749]'

      : 'bg-white/15 border-white/40'

  const selectColor =
    isDrugStore

      ? 'border-[#947440] bg-white/20'

      : 'border-white/20 bg-white/10'

  const exportButtonColor =
    isDrugStore

      ? 'bg-white text-[#1c3749] hover:bg-slate-100'

      : 'bg-[#c5a15c] text-[#1c3749] hover:bg-[#d6b477]'

  const selectedCompetency =
    competencies.find(

      competency =>
        competency.id === selectedId

    )

  /*
   * Exportar Excel.
   */

  async function handleExport() {

    if (

      !selectedCompetency ||

      exporting ||

      loading ||

      error

    ) {

      return

    }

    setExporting(true)

    setExportError('')

    try {

      await exportCompetencyExcel(

        selectedCompetency,

        companyId

      )

    } catch (error) {

      setExportError(

        error instanceof Error

          ? error.message

          : 'Não foi possível exportar a planilha.'

      )

    } finally {

      setExporting(false)

    }

  }

  return (

    <section

      className={`rounded-xl p-5 ${panelColor}`}

    >

      <div className="flex flex-col gap-5 sm:flex-row sm:justify-between">

        <div className="min-w-0 flex-1">

          <label

            htmlFor={`competency-${companyId}`}

            className="mb-2 block text-xs font-semibold tracking-wide"

          >

            COMPETÊNCIA

          </label>

          <select

            id={`competency-${companyId}`}

            aria-label={`Competência de ${companyName}`}

            value={selectedId}

            onChange={event => {

              setExportError('')

              onSelect(event.target.value)

            }}

            disabled={

              competencies.length === 0 ||

              exporting

            }

            className={`w-full rounded-lg border px-3 py-2 text-base font-bold outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:max-w-64 ${selectColor}`}

          >

            <option value="" className="bg-white text-slate-900">
              {competencies.length ? 'Selecione competência' : 'Nenhuma competência'}
            </option>

            {competencies.map(competency => (

              <option

                key={competency.id}

                value={competency.id}

                className="bg-white text-slate-900"

              >

                {competencyLabel(competency)}

              </option>

            ))}

          </select>

          <p className="mt-3 flex items-center gap-2 text-sm">

            <Building2

              size={16}

              className="shrink-0"

            />

            <span className="break-words">

              {companyName}

            </span>

          </p>

        </div>

        {/* Totalizador */}

        <div

          className="sm:text-right"

          aria-live="polite"

        >

          <p className="text-xs font-semibold tracking-wide">

            TOTAL DO MÊS

          </p>

          <p className="mt-1 break-words text-3xl font-bold sm:text-4xl">

            {!selectedCompetency || loading || error

              ? '—'

              : formatBRL(total)

            }

          </p>

          <p className="mt-1 text-sm opacity-80">

            {!selectedCompetency ? null : error

              ? 'Erro ao carregar lançamentos'

              : loading

                ? 'Carregando...'

                : `${count} ${

                    count === 1

                      ? 'pessoa incluída'

                      : 'pessoas incluídas'

                  }`

            }

          </p>

        </div>

      </div>

      {/* Botões de ação */}

      <div className="mt-5 flex flex-wrap justify-end gap-2">

        {selectedCompetency && (<button

          type="button"

          onClick={onActivate}

          aria-pressed={active}

          className={`flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${

            active

              ? activeButtonColor

              : buttonColor

          }`}

        >

          {active

            ? <CheckCircle2 size={16} />

            : <List size={16} />

          }

          {active

            ? 'Visualizando lançamentos'

            : 'Ver lançamentos'

          }

        </button>)}

        <button

          type="button"

          onClick={onCreate}

          disabled={exporting}

          className={`flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${buttonColor}`}

        >

          <Plus size={17} />

          Nova competência

        </button>

        <button

          type="button"

          onClick={() =>

            void handleExport()

          }

          disabled={

            !selectedCompetency ||

            exporting ||

            loading ||

            error

          }

          aria-label={`Exportar Excel de ${companyName}`}

          aria-busy={exporting}

          className={`flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${exportButtonColor}`}

        >

          <Download size={17} />

          {exporting

            ? 'Exportando...'

            : 'Exportar Excel'

          }

        </button>

      </div>

      {exportError && (

        <div

          role="alert"

          className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"

        >

          {exportError}

        </div>

      )}

    </section>

  )

}

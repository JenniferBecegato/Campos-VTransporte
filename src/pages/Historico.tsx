import { useFeedback } from '../hooks/useFeedback'
import {
  useEffect,
  useRef,
  useState,
  type FormEvent
} from 'react'

import {
  useNavigate
} from 'react-router'

import {

  Building2,
  CalendarDays,
  FolderOpen,
  Download,
  Trash2,
  Minus,
  Plus,
  X,
  CheckCircle2,
  History,
  RefreshCw,
  Search

} from 'lucide-react'

import {

  COMPANY_NAMES

} from '../types/company'

import type {

  CompanyId

} from '../types/company'

import {

  listCompetencyHistory,
  deleteCompetency

} from '../services/historyService'

import type {

  CompetencyHistoryItem

} from '../services/historyService'

import {

  exportCompetencyExcel

} from '../services/excelService'

import {

  competencyLabel

} from '../utils/competency'

import {

  formatBRL

} from '../utils/money'

import {

  useCurrentYear

} from '../hooks/useCurrentYear'

const COMPANY_IDS: CompanyId[] = [1, 2]

const MONTHS = [

  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro'

]

type MonthFilter =
  number | 'all'

type YearFilter =
  number | 'all'

interface PeriodFilter {

  month: MonthFilter

  year: YearFilter

}

interface BusyAction {

  id: string

  type: 'export' | 'delete'

}

export default function Historico() {

  const navigate = useNavigate()
  const { feedback, notify } = useFeedback()
  const [target, setTarget] = useState<CompetencyHistoryItem | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (target) dialog.current?.showModal()
  }, [target])

  const currentYear = useCurrentYear()

  const [activeCompanyId, setActiveCompanyId] =
    useState<CompanyId>(1)

  const [history, setHistory] =

    useState<Record<CompanyId, CompetencyHistoryItem[]>>({

      1: [],

      2: []

    })

  const [loading, setLoading] =
    useState(true)

  const [loadError, setLoadError] =
    useState('')

  const [error, setError] =
    useState('')

  const [notice, setNotice] =
    useState('')

  const [busy, setBusy] =
    useState<BusyAction | null>(null)

  const [reload, setReload] =
    useState(0)

  /*
   * Filtros que estão sendo preenchidos.
   */

  const [monthFilter, setMonthFilter] =
    useState<MonthFilter>('all')

  const [yearFilter, setYearFilter] =
    useState('')

  /*
   * Filtros efetivamente aplicados.
   */

  const [appliedFilter, setAppliedFilter] =
    useState<PeriodFilter>({

      month: 'all',

      year: 'all'

    })

  /*
   * Carregar histórico das duas empresas.
   */

  useEffect(() => {

    let active = true

    Promise.all([

      listCompetencyHistory(1),

      listCompetencyHistory(2)

    ])

      .then(([orlando, drugStore]) => {

        if (!active) return

        setHistory({

          1: orlando,

          2: drugStore

        })

      })

      .catch(error => {

        if (!active) return

        setLoadError(

          error instanceof Error

            ? error.message

            : 'Erro ao carregar o histórico.'

        )

      })

      .finally(() => {

        if (active) {

          setLoading(false)

        }

      })

    return () => {

      active = false

    }

  }, [reload])

  const selectedYear = appliedFilter.year
  const baseYear = yearFilter.length === 4 ? Number(yearFilter) : currentYear

  function stepYear(delta: number) {
    setYearFilter(String(Math.min(9999, Math.max(1900, baseYear + delta))))
  }

  /*
   * Filtrar as competências.
   */

  function getFilteredHistory(

    companyId: CompanyId

  ) {

    return history[companyId].filter(

      competency => {

        const matchesMonth =

          appliedFilter.month === 'all' ||

          competency.month === appliedFilter.month

        const matchesYear =

          selectedYear === 'all' ||

          competency.year === selectedYear

        return (

          matchesMonth &&

          matchesYear

        )

      }

    )

  }

  const selectedHistory =
    getFilteredHistory(activeCompanyId)

  /*
   * Aplicar os filtros ao clicar em Buscar.
   */

  function handleSearch(

    event: FormEvent<HTMLFormElement>

  ) {

    event.preventDefault()

    if (loading || busy) return

    setAppliedFilter({

      month: monthFilter,

      year: yearFilter ? Number(yearFilter) : 'all'

    })

    setNotice('')

    setError('')

  }

  /*
   * Alternar empresas.
   * Os filtros são preservados.
   */

  function selectCompany(

    companyId: CompanyId

  ) {

    setActiveCompanyId(companyId)

    setError('')

    setNotice('')

  }

  /*
   * Atualizar o histórico.
   */

  function refreshHistory() {

    setLoadError('')

    setError('')

    setNotice('')

    setLoading(true)

    setReload(

      previous => previous + 1

    )

  }

  /*
   * Abrir uma competência pelo histórico.
   *
   * O parâmetro consulta permite abrir
   * intencionalmente meses de outros anos.
   */

  function openCompetency(

    competency: CompetencyHistoryItem

  ) {

    navigate(

      `/competencia?empresa=${competency.company_id}&id=${competency.id}&ano=${competency.year}`

    )

  }

  /*
   * Exportar Excel.
   */

  async function handleExport(

    competency: CompetencyHistoryItem

  ) {

    if (busy) return

    setBusy({

      id: competency.id,

      type: 'export'

    })

    setError('')

    setNotice('')

    try {

      await exportCompetencyExcel(

        competency,

        competency.company_id

      )

      setNotice(

        'Arquivo Excel gerado com sucesso.'

      )

    } catch (error) {

      setError(

        error instanceof Error

          ? error.message

          : 'Erro ao exportar a competência.'

      )

    } finally {

      setBusy(null)

    }

  }

  /*
   * Excluir competência.
   */

  async function handleDelete(

    competency: CompetencyHistoryItem

  ) {

    if (busy) return

    dialog.current?.close()

    setBusy({

      id: competency.id,

      type: 'delete'

    })

    setError('')

    setNotice('')

    try {

      await deleteCompetency(

        competency.id,

        competency.company_id

      )

      setHistory(previous => ({

        ...previous,

        [competency.company_id]:

          previous[competency.company_id].filter(

            item => item.id !== competency.id

          )

      }))

      notify({ message: 'Competência excluída com sucesso.' })

    } catch (error) {

      setError(

        error instanceof Error

          ? error.message

          : 'Erro ao excluir a competência.'

      )

    } finally {

      setBusy(null)

    }

  }

  return (

    <section>
      {feedback}

      {/* Título */}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

        <div>

          <h1 className="flex items-center gap-2 text-xl font-bold text-campos-navy sm:text-2xl">

            <History size={24} />

            Histórico de competências

          </h1>

          <p className="mt-1 text-sm text-slate-500">

            Consulte os meses anteriores de cada empresa.

          </p>

        </div>

        <button

          type="button"

          onClick={refreshHistory}

          disabled={loading || busy !== null}

          className="flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-campos-navy disabled:opacity-50"

        >

          <RefreshCw size={16} />

          Atualizar

        </button>

      </div>

      {/* Seleção das empresas */}

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">

        {COMPANY_IDS.map(companyId => {

          const isDrugStore =
            companyId === 2

          const isActive =
            activeCompanyId === companyId

          return (

            <button

              key={companyId}

              type="button"

              onClick={() =>
                selectCompany(companyId)
              }

              disabled={
                loading ||
                busy !== null
              }

              aria-pressed={isActive}

              className={`rounded-xl p-5 text-left transition-all disabled:opacity-70 ${

                isDrugStore

                  ? 'bg-[#c5a15c] text-[#1c3749]'

                  : 'bg-[#1c3749] text-white'

              } ${

                isActive

                  ? 'ring-2 ring-slate-500 ring-offset-2'

                  : 'opacity-85 hover:opacity-100'

              }`}

            >

              <div className="flex items-center justify-between gap-2">

                <div className="flex items-center gap-2">

                  <Building2 size={21} />

                  <h2 className="text-lg font-semibold">

                    {COMPANY_NAMES[companyId]}

                  </h2>

                </div>

                {isActive && (

                  <CheckCircle2 size={20} />

                )}

              </div>

              <p className="mt-3 text-sm">

                {loading

                  ? 'Carregando...'

                  : loadError

                    ? 'Histórico indisponível'

                    : `${getFilteredHistory(companyId).length} competência(s) no período`

                }

              </p>

            </button>

          )

        })}

      </div>

      {/* Empresa selecionada */}

      <h2 className="mb-3 text-lg font-semibold text-campos-navy">

        Competências — {COMPANY_NAMES[activeCompanyId]}

      </h2>

      {/* FILTROS */}

      <form

        onSubmit={handleSearch}

        className="mb-3 flex flex-col gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 sm:flex-row sm:items-end sm:gap-3"

      >

        {/* Filtro por mês */}

        <div className="min-w-0 flex-1">

          <label

            htmlFor="history-month"

            className="mb-1 block text-sm font-medium text-campos-navy"

          >

            Mês

          </label>

          <select

            id="history-month"

            value={monthFilter}

            onChange={event =>

              setMonthFilter(

                event.target.value === 'all'

                  ? 'all'

                  : Number(event.target.value)

              )

            }

            disabled={loading || busy !== null}

            className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-campos-navy outline-none focus:border-campos-navy"

          >

            <option value="all">

              Todos os meses

            </option>

            {MONTHS.map((month, index) => (

              <option

                key={month}

                value={index + 1}

              >

                {month}

              </option>

            ))}

          </select>

        </div>

        {/* Filtro por ano */}

        <div className="min-w-0 flex-1">

          <label

            htmlFor="history-year"

            className="mb-1 block text-sm font-medium text-campos-navy"

          >

            Ano

          </label>

          <div className="flex h-9 items-center overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-campos-navy">
            <button type="button" aria-label="Diminuir ano" onClick={() => stepYear(-1)}
              disabled={loading || busy !== null || baseYear <= 1900}
              className="grid h-full w-10 shrink-0 place-items-center border-r border-slate-200 hover:bg-slate-100 disabled:opacity-40">
              <Minus size={16} />
            </button>
            <input id="history-year" type="text" inputMode="numeric" maxLength={4}
              pattern="19[0-9]{2}|[2-9][0-9]{3}" title="Digite um ano entre 1900 e 9999 ou deixe em branco para todos os anos"
              placeholder="Todos os anos" value={yearFilter}
              onChange={event => setYearFilter(event.target.value.replace(/\D/g, ''))}
              disabled={loading || busy !== null}
              className="min-w-0 flex-1 text-center text-sm tabular-nums text-campos-navy outline-none placeholder:text-campos-navy" />
            {yearFilter && (
              <button type="button" aria-label="Todos os anos" title="Todos os anos"
                disabled={loading || busy !== null} onClick={() => setYearFilter('')}
                className="grid size-7 place-items-center rounded-full text-slate-500 hover:bg-slate-100">
                <X size={14} />
              </button>
            )}
            <button type="button" aria-label="Aumentar ano" onClick={() => stepYear(1)}
              disabled={loading || busy !== null || baseYear >= 9999}
              className="grid h-full w-10 shrink-0 place-items-center border-l border-slate-200 hover:bg-slate-100 disabled:opacity-40">
              <Plus size={16} />
            </button>
          </div>

        </div>

        {/* Buscar */}

        <button

          type="submit"

          disabled={loading || busy !== null}

          className="flex items-center justify-center gap-2 rounded-full bg-campos-navy h-9 px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"

        >

          <Search size={15} />

          Buscar

        </button>

      </form>

      {/* Período aplicado */}

      {!loading && !loadError && (

        <p className="mb-3 text-xs text-slate-500">

          Período:{' '}

          {appliedFilter.month === 'all'

            ? 'Todos os meses'

            : MONTHS[appliedFilter.month - 1]

          }

          {' — '}

          {selectedYear === 'all'

            ? 'Todos os anos'

            : selectedYear

          }

        </p>

      )}

      {/* Mensagens */}

      {notice && (

        <div

          role="status"

          className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700"

        >

          {notice}

        </div>

      )}

      {(loadError || error) && (

        <div

          role="alert"

          className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"

        >

          {loadError || error}

        </div>

      )}

      {/* Carregamento */}

      {loading && (

        <div className="rounded-xl border border-slate-300 bg-white p-8 text-center text-sm text-slate-500">

          Carregando histórico...

        </div>

      )}

      {/* Nenhuma competência */}

      {!loading &&

        !loadError &&

        selectedHistory.length === 0 && (

          <div className="rounded-xl border border-slate-300 bg-white p-8 text-center">

            <CalendarDays

              size={32}

              className="mx-auto mb-3 text-slate-400"

            />

            <p className="text-sm font-medium text-slate-600">

              Nenhuma competência encontrada no período selecionado.

            </p>

            <p className="mt-1 text-xs text-slate-500">

              Selecione outro mês ou ano para consultar o histórico.

            </p>

          </div>

        )}

      {/* Lista das competências */}

      {!loading && !loadError && (

        <div className="space-y-2">

          {selectedHistory.map(competency => {

            const exporting =

              busy?.id === competency.id &&

              busy.type === 'export'

            const deleting =

              busy?.id === competency.id &&

              busy.type === 'delete'

            return (

              <article

                key={competency.id}

                className="rounded-xl border border-slate-300 bg-white px-4 py-3 lg:flex lg:items-center lg:gap-5"

              >

                <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

                  <div className="flex min-w-0 items-center gap-3">

                    <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${

                      activeCompanyId === 2

                        ? 'bg-[#f5e8cb] text-[#80612d]'

                        : 'bg-[#eaf0f2] text-[#1c3749]'

                    }`}>

                      <CalendarDays size={19} />

                    </div>

                    <div className="min-w-0">

                      <h3 className="text-base font-bold text-campos-navy">

                        {competencyLabel(competency)}

                      </h3>

                      <p className="text-xs text-slate-500">

                        {competency.people_count}

                        {' '}

                        {competency.people_count === 1

                          ? 'funcionário'

                          : 'funcionários'

                        }

                      </p>

                    </div>

                  </div>

                  {/* Total mensal */}

                  <div className="sm:text-right">

                    <p className="text-xs font-semibold tracking-wide text-slate-500">

                      TOTAL DO MÊS

                    </p>

                    <p className="break-words text-lg font-bold text-campos-navy">

                      {formatBRL(competency.total)}

                    </p>

                  </div>

                </div>

                {/* Ações */}

                <div className="mt-2 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-2 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">

                  <button

                    type="button"

                    disabled={busy !== null}

                    onClick={() =>

                      openCompetency(competency)

                    }

                    className="flex items-center justify-center gap-2 rounded-full bg-[#1c3749] px-3 py-2 text-sm font-semibold text-white hover:bg-[#294c64] disabled:opacity-50"

                  >

                    <FolderOpen size={16} />

                    Abrir

                  </button>

                  <button

                    type="button"

                    disabled={busy !== null}

                    onClick={() =>

                      void handleExport(competency)

                    }

                    className="flex items-center justify-center gap-2 rounded-full bg-[#c5a15c] px-3 py-2 text-sm font-semibold text-[#1c3749] hover:bg-[#d6b477] disabled:opacity-50"

                  >

                    <Download size={16} />

                    {exporting

                      ? 'Exportando...'

                      : 'Exportar Excel'

                    }

                  </button>

                  <button

                    type="button"

                    disabled={busy !== null}

                    onClick={() =>

                      setTarget(competency)

                    }

                    className="flex items-center justify-center gap-2 rounded-full border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"

                  >

                    <Trash2 size={16} />

                    {deleting

                      ? 'Excluindo...'

                      : 'Excluir'

                    }

                  </button>

                </div>

              </article>

            )

          })}

        </div>

      )}

      <dialog ref={dialog} onClose={() => setTarget(null)}
        aria-labelledby="delete-title" aria-describedby="delete-period delete-warning"
        className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-center text-campos-navy shadow-2xl backdrop:bg-slate-950/45 backdrop:backdrop-blur-sm sm:p-6">
        {target && (
          <>
            <button type="button" aria-label="Fechar" onClick={() => dialog.current?.close()}
              className="absolute right-3 top-3 rounded-full p-2 text-slate-500 hover:bg-slate-100">
              <X size={18} />
            </button>
            <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={25} />
            </div>
            <h2 id="delete-title" className="text-xl font-bold">Excluir competência?</h2>
            <p id="delete-period" className="mt-1 text-sm font-medium text-slate-600">
              {COMPANY_NAMES[target.company_id]} · {competencyLabel(target)}
            </p>
            <dl className="my-5 grid grid-cols-2 divide-x divide-slate-300 rounded-xl bg-[#eaf0f2] py-3">
              <div>
                <dt className="text-xs text-slate-600">Total do mês</dt>
                <dd className="mt-1 break-words font-bold">{formatBRL(target.total)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-600">Funcionários</dt>
                <dd className="mt-1 font-bold">{target.people_count}</dd>
              </div>
            </dl>
            <div id="delete-warning" className="text-sm leading-5 text-slate-600">
              <p>Todos os lançamentos deste mês serão excluídos. Os cadastros dos funcionários serão mantidos.</p>
              <p className="mt-2 font-semibold text-red-700">Esta ação não pode ser desfeita.</p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm font-semibold">
              <button type="button" autoFocus onClick={() => dialog.current?.close()}
                className="rounded-full border border-slate-300 py-3 hover:bg-slate-50">Cancelar</button>
              <button type="button" disabled={busy !== null} onClick={() => void handleDelete(target)}
                className="rounded-full bg-red-600 py-3 text-white hover:bg-red-700">Excluir</button>
            </div>
          </>
        )}
      </dialog>
    </section>

  )

}

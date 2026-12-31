import StatusField from '../components/StatusField'
import CompetencyList from '../components/CompetencyList'
import { useFeedback } from '../hooks/useFeedback'
import { useEffect, useState } from 'react'

import {
  Link,
  useSearchParams
} from 'react-router'

import {
  UserPlus,
  Users,
  LoaderCircle,
  Search,
  AlertTriangle,
  Filter,
  Settings
} from 'lucide-react'

import CompanyCompetencyPanel from '../components/CompanyCompetencyPanel'
import NewCompetencyModal from '../components/NewCompetencyModal'
import MonthlyEntryRow from '../components/MonthlyEntryRow'
import StatusOptionsPanel from '../components/StatusOptionsPanel'

import { listEmployees } from '../services/employeeService'

import {
  listCompetencies,
  createCompetency,
  listMonthlyEntries,
  updateMonthlyEntry,
  addEmployeeToCompetency,
  listStatusOptions,
  createStatusOption,
  setStatusArchived,
  getCompanyName
} from '../services/competencyService'

import { COMPANY_NAMES } from '../types/company'

import type { CompanyId } from '../types/company'
import type { Employee } from '../types/employee'

import type {
  Competency,
  MonthlyEntry,
  MonthlyEntryPatch,
  StatusOption
} from '../types/competency'

import {
  competencyLabel,
  calculateTotal,
  hasAmountDifference
} from '../utils/competency'

import { formatBRL } from '../utils/money'

import { useCurrentYear } from '../hooks/useCurrentYear'


const hiddenStatuses = new Set(['outra', 'doida', 'lololoo'])

interface CompanyData {
  companyName: string
  competencies: Competency[]
  employees: Employee[]
}

interface EntryData {
  competencyId: string
  entries: MonthlyEntry[]
}

interface EntryError {
  competencyId: string
  message: string
}

interface Feedback {
  companyId: CompanyId
  competencyId: string
  message: string
}

const COMPANY_IDS: CompanyId[] = [1, 2]

const EMPTY_COMPANIES: Record<CompanyId, CompanyData> = {

  1: {
    companyName: 'Orlando',
    competencies: [],
    employees: []
  },

  2: {
    companyName: 'Drug Store',
    competencies: [],
    employees: []
  }

}

function errorMessage(

  error: unknown,

  fallback: string

) {

  return error instanceof Error

    ? error.message

    : fallback

}

function normalizeSearch(value: string) {

  return value

    .normalize('NFD')

    .replace(/[\u0300-\u036f]/g, '')

    .toLocaleLowerCase('pt-BR')

    .trim()

}

/*
 * Carregar lançamentos por empresa
 * e competência.
 */

function useCompanyEntries(

  companyId: CompanyId,

  competencyId: string

) {

  const [data, setData] =
    useState<EntryData | null>(null)

  const [error, setError] =
    useState<EntryError | null>(null)

  const [reload, setReload] =
    useState(0)

  useEffect(() => {

    if (!competencyId) return

    let active = true

    listMonthlyEntries(

      competencyId,

      companyId

    )

      .then(entries => {

        if (!active) return

        if (

          entries.some(entry =>

            entry.company_id !== companyId ||

            entry.competency_id !== competencyId

          )

        ) {

          throw new Error(

            'Foram retornados lançamentos de outra competência ou empresa.'

          )

        }

        setData({

          competencyId,

          entries

        })

        setError(null)

      })

      .catch(error => {

        if (!active) return

        setError({

          competencyId,

          message: errorMessage(

            error,

            'Erro ao carregar lançamentos.'

          )

        })

      })

    return () => {

      active = false

    }

  }, [companyId, competencyId, reload])

  const currentError =

    error?.competencyId === competencyId

      ? error.message

      : ''

  const loaded = Boolean(

    competencyId &&

    data?.competencyId === competencyId &&

    !currentError

  )

  const entries =

    loaded && data

      ? data.entries

      : []

  function updateEntries(

    targetId: string,

    updater: (

      previous: MonthlyEntry[]

    ) => MonthlyEntry[]

  ) {

    setData(previous => {

      if (

        !previous ||

        previous.competencyId !== targetId

      ) {

        return previous

      }

      return {

        ...previous,

        entries: updater(previous.entries)

      }

    })

  }

  function clear() {

    setData(null)

    setError(null)

  }

  function retry() {

    clear()

    setReload(

      previous => previous + 1

    )

  }

  return {

    entries,

    loaded,

    error: currentError,

    loading: Boolean(

      competencyId &&

      !loaded &&

      !currentError

    ),

    updateEntries,

    clear,

    retry

  }

}

export default function Competencia() {

  const [searchParams, setSearchParams] =
    useSearchParams()

  /*
   * Ano vigente.
   */

  const currentYear =
    useCurrentYear()

  const [companies, setCompanies] =

    useState<Record<CompanyId, CompanyData>>(

      EMPTY_COMPANIES

    )

  const [selectedIds, setSelectedIds] =

    useState<Record<CompanyId, string>>({

      1: '',

      2: ''

    })

  const [allOptions, setOptions] =
    useState<StatusOption[]>([])
  const options = allOptions.filter(item => item.sort_order >= 0)

  const [loading, setLoading] =
    useState(true)

  const [loadError, setLoadError] =
    useState('')

  const [baseReload, setBaseReload] =
    useState(0)

  const [search, setSearch] =
    useState('')

  const [modalCompanyId, setModalCompanyId] =
    useState<CompanyId | null>(null)

  const [statusFilter, setStatusFilter] = useState('')
  const [statusOpen, setStatusOpen] =
    useState(false)

  const [draftStatuses, setDraftStatuses] = useState<Record<string, string>>({})
  const [outsideBusy, setOutsideBusy] =
    useState<string | null>(null)

  const { feedback, notify } = useFeedback()
  const [pending, setPending] = useState(0)

  const [actionErrorData, setActionErrorData] =
    useState<Feedback | null>(null)

  /*
   * Carregar dados das empresas.
   */

  useEffect(() => {

    let active = true

    async function loadCompany(

      companyId: CompanyId

    ): Promise<CompanyData> {

      const [

        competencies,

        employees,

        companyName

      ] = await Promise.all([

        listCompetencies(companyId),

        listEmployees(companyId),

        getCompanyName(companyId)

      ])

      if (

        competencies.some(

          competency =>

            competency.company_id !== companyId

        ) ||

        employees.some(

          employee =>

            employee.company_id !== companyId

        )

      ) {

        throw new Error(

          'Foram retornados cadastros de outra empresa.'

        )

      }

      return {

        competencies,

        employees,

        companyName

      }

    }

    Promise.all([

      loadCompany(1),

      loadCompany(2),

      listStatusOptions()

    ])

      .then(([orlando, drugStore, statusOptions]) => {

        if (!active) return

        setCompanies({

          1: orlando,

          2: drugStore

        })

        setOptions(statusOptions.filter(option => !hiddenStatuses.has(option.label.trim().toLowerCase())))

      })

      .catch(error => {

        if (!active) return

        setLoadError(

          errorMessage(

            error,

            'Erro ao carregar dados.'

          )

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

  }, [baseReload])

  /*
   * Identificar a empresa e competência
   * solicitadas pela URL.
   */

  const requestedId =
    searchParams.get('id')

  const requestedCompany =
    searchParams.get('empresa')

  const historyYear = Number(searchParams.get('ano'))
  const displayYear = requestedId && companies[requestedCompany === '2' ? 2 : 1].competencies.some(
    item => item.id === requestedId && item.year === historyYear
  ) ? historyYear : currentYear

  const visibleCompetencies = {
    1: companies[1].competencies.filter(item => item.year === displayYear),
    2: companies[2].competencies.filter(item => item.year === displayYear)
  }

  const activeCompanyId: CompanyId =

    requestedCompany === '2'

      ? 2

      : requestedCompany === '1'

        ? 1

        : companies[2].competencies.some(

            competency => competency.id === requestedId

          )

          ? 2

          : 1

  // A consulta já ordena por ano e mês decrescentes, por empresa.
  function getSelectedCompetency(

    companyId: CompanyId

  ) {

    const list = visibleCompetencies[companyId]

    const fromUrl =

      activeCompanyId === companyId

        ? list.find(

            competency => competency.id === requestedId

          )

        : undefined

    return (

      fromUrl ??

      list.find(

        competency =>

          competency.id === selectedIds[companyId]

      )

    )

  }

  const selections = {

    1: getSelectedCompetency(1),

    2: getSelectedCompetency(2)

  }

  const orlandoId =
    selections[1]?.id ?? ''

  const drugStoreId =
    selections[2]?.id ?? ''

  const orlandoEntries =
    useCompanyEntries(1, orlandoId)

  const drugStoreEntries =
    useCompanyEntries(2, drugStoreId)

  const entriesByCompany = {

    1: orlandoEntries,

    2: drugStoreEntries

  }

  const selected =
    selections[activeCompanyId]

  const selectedId =
    selected?.id ?? ''

  const employees =
    companies[activeCompanyId].employees

  const activeEntryData =
    entriesByCompany[activeCompanyId]

  const entries =
    activeEntryData.entries

  const entriesLoaded =
    activeEntryData.loaded

  const currentEntryError =
    activeEntryData.error

  const actionError =

    actionErrorData?.companyId === activeCompanyId &&

    actionErrorData.competencyId === selectedId

      ? actionErrorData.message

      : ''

  const employeeMap = new Map(

    employees.map(employee => [

      employee.id,

      employee

    ])

  )

  const entryMap = new Map(

    entries.map(entry => [

      entry.employee_id,

      entry

    ])

  )

  const activeEntries = entries

    .filter(entry => !entry.removed)

    .sort((a, b) => {

      const nameA =

        employeeMap.get(a.employee_id)?.name ?? ''

      const nameB =

        employeeMap.get(b.employee_id)?.name ?? ''

      return nameA.localeCompare(

        nameB,

        'pt-BR'

      )

    })

  const roster = selected?.from_previous_month
    ? employees.filter(employee => entryMap.has(employee.id))
    : employees
  const statusLabel = options.find(option => option.id === statusFilter)?.label
  const visibleEmployees = roster
    .filter(employee => {
      const entry = entryMap.get(employee.id)
      const included = Boolean(entry && !entry.removed)
      const status = included ? entry?.status : draftStatuses[`${selectedId}:${employee.id}`] ?? entry?.status
      return statusFilter === 'normal' ? !status : !statusFilter || status === statusLabel
    })
    .filter(employee => normalizeSearch(employee.name).includes(normalizeSearch(search)))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }))

  const blankCount = activeEntries.filter(

    entry => entry.amount === null

  ).length

  const differentCount = activeEntries.filter(entry => {

    const employee =
      employeeMap.get(entry.employee_id)

    return employee

      ? hasAmountDifference(

          entry.amount,

          employee.default_amount

        )

      : false

  }).length

  /*
   * Somente funcionários marcados
   * para revisão interna.
   */

  const reviewCount = employees.filter(

    employee =>

      employee.active &&

      employee.receives_vt &&

      employee.needs_default_review

  ).length

  /*
   * Alterar competência selecionada.
   */

  function changeCompetency(

    companyId: CompanyId,

    id: string,

    year = displayYear

  ) {

    const currentId =

      selections[companyId]?.id ?? ''

    if (

      companyId === activeCompanyId &&

      id === currentId &&

      year === displayYear

    ) {

      return

    }

    if (id !== currentId) {

      entriesByCompany[companyId].clear()

    }

    setSelectedIds({

      1: orlandoId,

      2: drugStoreId,

      [companyId]: id

    })

    setSearch('')
    setStatusFilter('')
    setStatusOpen(false)


    setActionErrorData(null)

    const params: Record<string, string> = {

      empresa: String(companyId)

    }

    if (id) {

      params.id = id

    }

    if (id && year !== currentYear) {

      params.ano = String(year)

    }

    setSearchParams(params)

  }

  /*
   * Alternar empresa.
   */

  function activateCompany(

    companyId: CompanyId

  ) {

    if (companyId === activeCompanyId) {

      return

    }

    changeCompetency(

      companyId,

      selections[companyId]?.id ?? ''

    )

  }

  function openCreate(

    companyId: CompanyId

  ) {

    activateCompany(companyId)

    setModalCompanyId(companyId)

  }

  /*
   * Criar uma competência.
   */

  async function handleCreate(

    companyId: CompanyId,

    month: number,

    year: number,

    sourceId: string | null

  ) {

    if (

      sourceId &&

      !companies[companyId].competencies.some(

        competency => competency.id === sourceId

      )

    ) {

      throw new Error(

        'A competência de origem deve pertencer à mesma empresa.'

      )

    }

    const created = await createCompetency(

      month,

      year,

      sourceId,

      companyId

    )

    setCompanies(previous => ({

      ...previous,

      [companyId]: {

        ...previous[companyId],

        competencies: [

          ...previous[companyId].competencies,

          created

        ].sort((a, b) =>

          b.year - a.year ||

          b.month - a.month

        )

      }

    }))

    if (sourceId || created.year === currentYear || created.year === displayYear) {
      changeCompetency(companyId, created.id, created.year)
    }

    notify({ message: 'Competência criada com sucesso.' })

  }

  /*
   * Atualizar lançamento mensal.
   */

  async function handleUpdate(

    entry: MonthlyEntry,

    patch: MonthlyEntryPatch

  ) {

    setPending(count => count + 1)
    try {
      const updated = await updateMonthlyEntry(

        entry.id,

        patch,

        entry.company_id

      )

      entriesByCompany[entry.company_id].updateEntries(

        entry.competency_id,

        previous => previous.map(item =>

          item.id === updated.id

            ? {

                ...item,

                ...patch,

                updated_at: updated.updated_at

              }

            : item

        )

      )

    } finally {
      setPending(count => count - 1)
    }
  }

  /*
   * Restaurar ou incluir funcionário.
   */

  const candidates = visibleEmployees.filter(employee => {
    const entry = entryMap.get(employee.id)
    return employee.company_id === activeCompanyId && (!entry || entry.removed)
  })

  async function addToList(employee: Employee) {
    const companyId = activeCompanyId
    const competencyId = selectedId
    const existingEntry = entryMap.get(employee.id)
    if (existingEntry && !existingEntry.removed) return
    const status = (draftStatuses[`${competencyId}:${employee.id}`] ?? existingEntry?.status) || null
    if (existingEntry?.removed) {

      await handleUpdate(

        existingEntry,

        {

          removed: false, status

        }

      )

    } else {

      const created = await addEmployeeToCompetency(

        competencyId,

        employee,

        companyId,
        status

      )

      entriesByCompany[companyId].updateEntries(

        competencyId,

        previous => previous.some(

          item => item.id === created.id

        )

          ? previous

          : [

              ...previous,

              created

            ]

      )

    }
    setDraftStatuses(previous => {
      const next = { ...previous }
      delete next[`${competencyId}:${employee.id}`]
      return next
    })

  }

  async function includeEmployees(person?: Employee) {
    const queue = person ? [person] : candidates
    if (!selectedId || !entriesLoaded || outsideBusy !== null || !queue.length) return
    setOutsideBusy(person?.id ?? 'all')
    setActionErrorData(null)
    let failed = 0
    try {
      for (let i = 0; i < queue.length; i += 5) {
        const results = await Promise.allSettled(queue.slice(i, i + 5).map(addToList))
        failed += results.filter(result => result.status === 'rejected').length
      }
      if (failed) {
        setActionErrorData({
          companyId: activeCompanyId,
          competencyId: selectedId,
          message: `Não foi possível adicionar ${failed} de ${queue.length}. Tente novamente para incluir quem faltou.`
        })
      }
    } finally {
      setOutsideBusy(null)
    }
  }

  /*
   * Cadastro de situações.
   */

  async function archiveStatus(option: StatusOption, archived: boolean) {
    const updated = await setStatusArchived(option, archived)
    setOptions(previous => previous.map(item => item.id === updated.id ? updated : item)
      .sort((a, b) => a.sort_order - b.sort_order))
    if (archived) {
      setStatusFilter(current => current === option.id ? '' : current)
      setDraftStatuses(previous => Object.fromEntries(
        Object.entries(previous).filter(([, value]) => value !== option.label)
      ))
    }
  }

  async function addStatus(label: string) {
    const normalized = label.trim().toLowerCase()
    if (hiddenStatuses.has(normalized)) throw new Error('Informe uma situação específica.')
    const existing = allOptions.find(item => item.label.trim().toLowerCase() === normalized)
    if (existing && existing.sort_order < 0) return archiveStatus(existing, false)
    if (existing) {
      throw new Error('Essa situação já está cadastrada.')
    }
    const nextOrder = Math.max(0, ...options.map(option => option.sort_order)) + 1
    const created = await createStatusOption(label.trim(), nextOrder)
    setOptions(previous => [...previous, created])
  }

  /*
   * Carregamento inicial.
   */

  if (loading) {

    return (

      <div className="py-10 text-center text-slate-500">

        Carregando competências...

      </div>

    )

  }

  if (loadError) {

    return (

      <div className="rounded-xl border bg-white p-5">

        <p role="alert" className="text-sm text-red-700">

          {loadError}

        </p>

        <button

          type="button"

          onClick={() => {

            setLoadError('')

            setLoading(true)

            setBaseReload(previous => previous + 1)

          }}

          className="mt-3 rounded-full bg-campos-navy px-4 py-2 text-sm text-white"

        >

          Tentar novamente

        </button>

      </div>

    )

  }

  return (

    <section>

      {/* Ano atual */}

      <p className="mb-2 text-sm font-medium text-slate-500">

        {displayYear === currentYear ? 'Ano vigente' : 'Ano consultado'}: {displayYear}

      </p>

      {/* Painéis das empresas */}

      <div className="mb-3 space-y-2">

        {COMPANY_IDS.map(companyId => {

          const company =
            companies[companyId]

          const companyEntries =
            entriesByCompany[companyId]

          return (

            <CompanyCompetencyPanel

              key={companyId}

              companyId={companyId}

              companyName={company.companyName}

              competencies={visibleCompetencies[companyId]}

              selectedId={
                selections[companyId]?.id ?? ''
              }

              total={

                calculateTotal(

                  companyEntries.entries.filter(

                    entry => !entry.removed

                  )

                )

              }

              count={

                companyEntries.entries.filter(

                  entry => !entry.removed

                ).length

              }

              active={
                activeCompanyId === companyId
              }

              loading={
                companyEntries.loading
              }

              error={
                Boolean(companyEntries.error)
              }

              onSelect={id =>

                changeCompetency(companyId, id)

              }

              onActivate={() =>

                activateCompany(companyId)

              }

              onCreate={() =>

                openCreate(companyId)

              }

            />

          )

        })}

      </div>

      {feedback}
      {selected && <>
      {/* Empresa selecionada */}

      <div className="mb-3">

        <div className="flex items-center gap-2">

          <span

            aria-hidden="true"

            className={`h-2.5 w-2.5 shrink-0 rounded-full ${

              activeCompanyId === 2

                ? 'bg-[#c5a15c]'

                : 'bg-[#1c3749]'

            }`}

          />

          <h2 className="text-base font-semibold text-campos-navy">

            Lançamentos — {COMPANY_NAMES[activeCompanyId]}

          </h2>
          <button type="button" aria-expanded={statusOpen} onClick={() => setStatusOpen(previous => !previous)}
            className="ml-auto flex shrink-0 items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-sm">
            <Settings size={16} /> Situações
          </button>

        </div>

        {selected && (

          <p className="mt-1 text-xs text-slate-600">

            {competencyLabel(selected)}

          </p>

        )}

      </div>

      {/* Avisos de revisão da importação */}

      {reviewCount > 0 && (

        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-[#faf2e1] p-4 text-sm text-amber-900 sm:flex-row sm:items-center">

          <AlertTriangle

            size={18}

            className="shrink-0"

          />

          <p className="flex-1 leading-6">

            Confira o <strong>valor padrão de {reviewCount} pessoas</strong> no
            cadastro antes de gerar o próximo mês.

          </p>

          <Link

            to={`/funcionarios?empresa=${activeCompanyId}`}

            className="shrink-0 rounded-full bg-amber-800 px-4 py-2 text-center text-sm font-semibold text-white"

          >

            Abrir cadastro

          </Link>

        </div>

      )}

      {/* Mensagens */}



      {actionError && (

        <p

          role="alert"

          className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"

        >

          {actionError}

        </p>

      )}

      {statusOpen && (

        <StatusOptionsPanel

          options={options}

          onAdd={addStatus}
          onRemove={option => archiveStatus(option, true)}


          onClose={() => setStatusOpen(false)}

        />

      )}

      {/* Busca */}

      <div className="mb-3 flex gap-2">

        <div className="flex min-w-0 flex-1 items-center rounded-full border border-slate-300 bg-white px-3">

          <Search

            size={18}

            className="shrink-0 text-slate-500"

          />

          <input

            type="search"

            value={search}

            onChange={event =>

              setSearch(event.target.value)

            }

            placeholder="Buscar pessoa..."

            aria-label={`Buscar pessoa de ${COMPANY_NAMES[activeCompanyId]} neste mês`}

            className="min-w-0 w-full bg-transparent px-3 py-[9px] text-sm outline-none"

          />

        </div>

        <label title="Filtrar por situação"
          className={`relative grid size-10 shrink-0 place-items-center rounded-full border focus-within:ring-2 focus-within:ring-campos-navy focus-within:ring-offset-2 ${statusFilter ? 'border-campos-navy bg-campos-navy text-white' : 'border-slate-300 bg-white text-campos-navy'}`}>
          <Filter size={18} aria-hidden="true" />
          <select aria-label="Filtrar por situação" value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
            className="absolute inset-0 size-full cursor-pointer text-center text-sm text-campos-navy opacity-0">
            <option value="">Todas as situações</option>
            <option value="normal">— normal —</option>
            {options.filter(item => item.label.trim()).map(item =>
              <option key={item.id} value={item.id}>{item.label}</option>
            )}
          </select>
        </label>
      </div>
      {statusFilter && (
        <button type="button" onClick={() => setStatusFilter('')}
          className="mb-3 flex items-center gap-2 rounded-full bg-campos-navy px-3 py-1.5 text-xs text-white"
          aria-label="Limpar filtro de situação">
          {statusFilter === 'normal' ? 'Normal' : statusLabel}
          <span aria-hidden="true">×</span>
        </button>
      )}

      {/* Avisos mensais */}

      {entriesLoaded &&

        (

          blankCount > 0 ||

          differentCount > 0

        ) && (

          <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">

            {blankCount > 0 && (

              <p>

                {blankCount} lançamento(s) com valor em branco.

              </p>

            )}

            {differentCount > 0 && (

              <p>

                {differentCount} lançamento(s) com diferença de pelo menos
                30% em relação ao valor padrão.

              </p>

            )}

            Confira os valores antes de exportar.

          </div>

        )}

      {/* Cabeçalho */}

      <div className="mb-1 flex items-center justify-end md:grid-cols-[minmax(0,1fr)_132px_160px_40px] gap-3 px-4 text-xs font-semibold text-slate-500 md:grid">

        <span className="hidden md:block">FUNCIONÁRIO</span>

        <span className="hidden text-center md:block">VALOR DO MÊS</span>

        <span className="hidden text-center md:block">SITUAÇÃO</span>

        <button type="button" onClick={() => void includeEmployees()}
          disabled={!entriesLoaded || !candidates.length || outsideBusy !== null || pending > 0}
          title={`Adicionar todos os visíveis (${candidates.length})`}
          aria-label="Adicionar todos os visíveis"
          className="flex h-9 items-center justify-center gap-1 rounded-full bg-campos-navy px-3 text-white hover:bg-slate-700 disabled:opacity-40 md:w-10 md:px-0">
          {outsideBusy === 'all' ? <LoaderCircle size={17} className="animate-spin" /> : (
            <span className="relative"><Users size={17} /><span className="absolute -right-1.5 -top-1 text-xs leading-none">+</span></span>
          )}
          <span className="ml-2 md:hidden">Adicionar todos</span>
        </button>

      </div>

      {/* Lista de funcionários */}

      <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">



        {selected &&

          !entriesLoaded &&

          !currentEntryError && (

            <p className="p-5 text-center text-sm text-slate-500">

              Carregando lançamentos...

            </p>

          )}

        {currentEntryError && (

          <div className="p-5 text-center">

            <p role="alert" className="text-sm text-red-700">

              {currentEntryError}

            </p>

            <button

              type="button"

              onClick={activeEntryData.retry}

              className="mt-3 rounded-full bg-campos-navy px-4 py-2 text-sm text-white"

            >

              Tentar novamente

            </button>

          </div>

        )}

        {entriesLoaded && visibleEmployees.length === 0 && (
          <p className="p-5 text-center text-sm text-slate-500">
            {roster.length ? 'Nenhum funcionário encontrado.' : selected?.from_previous_month
              ? 'O mês de origem não tinha funcionários incluídos.'
              : 'Nenhum funcionário cadastrado nesta unidade.'}
          </p>
        )}
        {entriesLoaded && (
          <ul className="divide-y divide-slate-200">
            {visibleEmployees.map(employee => {
              const entry = entryMap.get(employee.id)
              if (entry && !entry.removed) {
                return (
                  <MonthlyEntryRow key={entry.id} entry={entry} employee={employee}
                    options={options} onUpdate={patch => handleUpdate(entry, patch)} />
                )
              }
              const amount = entry ? entry.amount : employee.default_amount
              const key = `${selectedId}:${employee.id}`
              const status = draftStatuses[key] ?? entry?.status ?? ''
              const updateDraft = (value: string) =>
                setDraftStatuses(previous => ({ ...previous, [key]: value }))
              return (
                <li key={employee.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3 text-sm md:grid-cols-[minmax(0,1fr)_132px_160px_40px] md:gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{employee.name}</p>
                    {(!employee.active || !employee.receives_vt) && (
                      <p className="text-xs text-amber-800">
                        {[!employee.active && 'Inativo', !employee.receives_vt && 'Não recebe VT'].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  <span className="col-start-1 md:col-start-2 md:text-center">{amount === null ? 'Sem valor' : formatBRL(amount)}</span>
                  <div className="col-start-1 min-w-0 md:col-start-3">
                    <StatusField key={key} name={employee.name} value={status} options={options}
                      disabled={outsideBusy === employee.id || outsideBusy === 'all'}
                      onCommit={updateDraft} />
                  </div>
                  <button type="button" disabled={outsideBusy !== null}
                    onClick={() => void includeEmployees(employee)}
                    aria-label={`Adicionar ${employee.name} à lista`}
                    title="Adicionar à lista"
                    className="col-start-2 flex size-10 items-center justify-center justify-self-end rounded-full text-campos-navy hover:bg-green-50 hover:text-green-700 disabled:opacity-50 md:col-start-4">
                    {outsideBusy === employee.id
                      ? <LoaderCircle size={18} className="animate-spin" />
                      : <UserPlus size={18} />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {selected && entriesLoaded && (
        <>
          <p className="mt-3 text-xs text-slate-500">
            As alterações são salvas neste mês. Use Salvar Excel para baixar a lista.
          </p>
          <CompetencyList key={selected.id} competency={selected} entries={activeEntries}
            employees={employeeMap} busy={outsideBusy !== null || pending > 0}
            onRemove={entry => handleUpdate(entry, { removed: true })} />
        </>
      )}

      </>}

      {/* Modal de nova competência */}

      {modalCompanyId !== null && (

        <NewCompetencyModal

          key={modalCompanyId}

          companyName={
            COMPANY_NAMES[modalCompanyId]
          }

          competencies={
            companies[modalCompanyId].competencies
          }

          onCreate={(month, year, sourceId) =>

            handleCreate(

              modalCompanyId,

              month,

              year,

              sourceId

            )

          }

          onClose={() =>

            setModalCompanyId(null)

          }

        />

      )}

    </section>

  )

}

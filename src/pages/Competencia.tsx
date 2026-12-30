import { useEffect, useState } from 'react'

import {
  Link,
  useSearchParams
} from 'react-router'

import {
  Plus,
  Search,
  Building2,
  AlertTriangle,
  RotateCcw,
  Settings
} from 'lucide-react'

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
  setStatusOptionActive,
  getCompanyName
} from '../services/competencyService'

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

interface EntryData {
  competencyId: string
  entries: MonthlyEntry[]
}

export default function Competencia() {

  const [searchParams, setSearchParams] = useSearchParams()

  const [competencies, setCompetencies] = useState<Competency[]>([])

  const [employees, setEmployees] = useState<Employee[]>([])

  const [options, setOptions] = useState<StatusOption[]>([])

  const [company, setCompany] = useState('')

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [baseReload, setBaseReload] = useState(0)

  const [entryData, setEntryData] = useState<EntryData | null>(
    null
  )

  const [entryError, setEntryError] = useState<{
    competencyId: string
    message: string
  } | null>(null)

  const [entryReload, setEntryReload] = useState(0)

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)

  const [outsideBusy, setOutsideBusy] = useState<string | null>(
    null
  )

  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  /* Carregar os dados gerais */

  useEffect(() => {

    let ativo = true

    Promise.all([

      listCompetencies(),
      listEmployees(),
      listStatusOptions(),
      getCompanyName()

    ])
      .then(([
        competenciesData,
        employeesData,
        optionsData,
        companyData
      ]) => {

        if (!ativo) {
          return
        }

        setCompetencies(competenciesData)
        setEmployees(employeesData)
        setOptions(optionsData)
        setCompany(companyData)

      })
      .catch(error => {

        if (ativo) {

          setLoadError(
            error instanceof Error
              ? error.message
              : 'Erro ao carregar dados.'
          )

        }

      })
      .finally(() => {

        if (ativo) {
          setLoading(false)
        }

      })

    return () => {
      ativo = false
    }

  }, [baseReload])

  const requestedId = searchParams.get('id')

  const selected = competencies.find(
    competency => competency.id === requestedId
  ) ?? competencies[0]

  const selectedId = selected?.id ?? ''

  /* Carregar os lançamentos */

  useEffect(() => {

    if (!selectedId) {
      return
    }

    let ativo = true

    listMonthlyEntries(selectedId)
      .then(data => {

        if (ativo) {

          setEntryData({
            competencyId: selectedId,
            entries: data
          })

          setEntryError(null)

        }

      })
      .catch(error => {

        if (ativo) {

          setEntryError({
            competencyId: selectedId,
            message: error instanceof Error
              ? error.message
              : 'Erro ao carregar lançamentos.'
          })

        }

      })

    return () => {
      ativo = false
    }

  }, [selectedId, entryReload])

  const entriesLoaded =
    Boolean(selectedId) &&
    entryData?.competencyId === selectedId

  const currentEntryError =
    entryError?.competencyId === selectedId
      ? entryError.message
      : ''

  const entries = entriesLoaded
    ? entryData.entries
    : []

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

      return nameA.localeCompare(nameB, 'pt-BR')

    })

  const filteredEntries = activeEntries.filter(entry => {

    const name =
      employeeMap.get(entry.employee_id)?.name ?? ''

    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR')
      .includes(
        search
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLocaleLowerCase('pt-BR')
          .trim()
      )

  })

  const total = calculateTotal(entries)

  const blankCount = activeEntries.filter(
    entry => entry.amount === null
  ).length

  const differentCount = activeEntries.filter(entry => {

    const employee = employeeMap.get(entry.employee_id)

    return employee
      ? hasAmountDifference(
          entry.amount,
          employee.default_amount
        )
      : false

  }).length

  const reviewCount = employees.filter(
    employee =>
      employee.active &&
      employee.receives_vt &&
      (
        employee.needs_default_review ||
        employee.default_amount === null
      )
  ).length

  const outsideEmployees = employees
    .filter(employee => {

      const entry = entryMap.get(employee.id)

      if (entry) {
        return entry.removed
      }

      return (
        employee.active &&
        employee.receives_vt
      )

    })
    .sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR')
    )

  /* Selecionar uma competência */

  function changeCompetency(id: string) {

    setEntryData(null)
    setEntryError(null)
    setSearch('')
    setNotice('')
    setActionError('')

    setSearchParams({
      id
    })

  }

  /* Criar uma competência */

  async function handleCreate(
    month: number,
    year: number,
    sourceId: string | null
  ) {

    const created = await createCompetency(
      month,
      year,
      sourceId
    )

    setCompetencies(previous =>
      [...previous, created].sort(
        (a, b) =>
          b.year - a.year ||
          b.month - a.month
      )
    )

    changeCompetency(created.id)

    setNotice('Competência criada com sucesso.')

  }

  /* Atualizar somente o lançamento mensal */

  async function handleUpdate(
    entry: MonthlyEntry,
    patch: MonthlyEntryPatch
  ) {

    const updated = await updateMonthlyEntry(
      entry.id,
      patch
    )

    setEntryData(previous => {

      if (
        !previous ||
        previous.competencyId !== entry.competency_id
      ) {
        return previous
      }

      return {

        ...previous,

        entries: previous.entries.map(item =>
          item.id === updated.id
            ? {
                ...item,
                ...patch,
                updated_at: updated.updated_at
              }
            : item
        )

      }

    })

  }

  /* Restaurar ou incluir um funcionário */

  async function includeEmployee(employee: Employee) {

    const competencyId = selectedId

    if (!competencyId) {
      return
    }

    const existingEntry = entryMap.get(employee.id)

    setOutsideBusy(employee.id)
    setActionError('')
    setNotice('')

    try {

      if (existingEntry?.removed) {

        await handleUpdate(
          existingEntry,
          { removed: false }
        )

        setNotice('Funcionário restaurado neste mês.')

      } else {

        const created = await addEmployeeToCompetency(
          competencyId,
          employee
        )

        setEntryData(previous => {

          if (
            !previous ||
            previous.competencyId !== competencyId
          ) {
            return previous
          }

          return {

            ...previous,

            entries: [
              ...previous.entries,
              created
            ]

          }

        })

        setNotice('Funcionário incluído neste mês.')

      }

    } catch (error) {

      setActionError(
        error instanceof Error
          ? error.message
          : 'Erro ao incluir funcionário.'
      )

    } finally {

      setOutsideBusy(null)

    }

  }

  /* Situações personalizadas */

  async function addStatus(label: string) {

    const nextOrder =
      Math.max(
        0,
        ...options.map(option => option.sort_order)
      ) + 1

    const created = await createStatusOption(
      label,
      nextOrder
    )

    setOptions(previous => [
      ...previous,
      created
    ])

  }

  async function toggleStatus(option: StatusOption) {

    const updated = await setStatusOptionActive(
      option.id,
      !option.active
    )

    setOptions(previous =>
      previous.map(item =>
        item.id === updated.id
          ? updated
          : item
      )
    )

  }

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

        <p
          role="alert"
          className="text-sm text-red-700"
        >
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

      {/* Painel principal */}

      <div className="mb-3 rounded-xl bg-campos-navy p-5 text-white">

        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">

          <div className="min-w-0">

            <label
              htmlFor="competency-select"
              className="mb-2 block text-xs font-semibold tracking-wide text-slate-300"
            >
              COMPETÊNCIA
            </label>

            <select
              id="competency-select"
              value={selectedId}
              onChange={event =>
                changeCompetency(event.target.value)
              }
              disabled={competencies.length === 0}
              className="max-w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-base font-bold text-white sm:min-w-64"
            >

              {competencies.length === 0 && (

                <option
                  value=""
                  className="text-campos-navy"
                >
                  Nenhuma competência
                </option>

              )}

              {competencies.map(competency => (

                <option
                  key={competency.id}
                  value={competency.id}
                  className="text-campos-navy"
                >
                  {competencyLabel(competency)}
                </option>

              ))}

            </select>

            <p className="mt-2 flex items-center gap-2 text-sm text-slate-200">

              <Building2 size={16} className="shrink-0" />

              {company}

            </p>

          </div>

          <div className="sm:text-right">

            <p className="text-xs font-semibold tracking-wide text-slate-300">
              TOTAL DO MÊS
            </p>

            <p className="mt-1 break-words text-3xl font-bold sm:text-4xl">

              {selected && !entriesLoaded
                ? '—'
                : formatBRL(total)}

            </p>

            <p className="mt-1 text-sm text-slate-300">

              {selected && !entriesLoaded
                ? 'Carregando...'
                : `${activeEntries.length} pessoas`}

            </p>

          </div>

        </div>

        <div className="mt-4 flex justify-end">

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex items-center justify-center gap-2 rounded-full border border-white/40 px-5 py-2.5 text-sm font-semibold hover:bg-white/10"
          >
            <Plus size={18} />

            Nova competência

          </button>

        </div>

      </div>

      {/* Aviso de revisão */}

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
            to="/funcionarios"
            className="shrink-0 rounded-full bg-amber-800 px-4 py-2 text-center text-sm font-semibold text-white"
          >
            Conferir no cadastro
          </Link>

        </div>

      )}

      {/* Mensagens */}

      {notice && (

        <p
          role="status"
          className="mb-3 rounded-lg bg-green-50 p-3 text-sm text-green-700"
        >
          {notice}
        </p>

      )}

      {actionError && (

        <p
          role="alert"
          className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {actionError}
        </p>

      )}

      {/* Busca e configuração */}

      <div className="mb-3 flex flex-col gap-2 sm:flex-row">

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
            aria-label="Buscar pessoa neste mês"
            className="min-w-0 w-full bg-transparent px-3 py-3 text-sm outline-none"
          />

        </div>

        <button
          type="button"
          onClick={() => setStatusOpen(previous => !previous)}
          className="flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-3 text-sm"
        >
          <Settings size={16} />

          Situações

        </button>

      </div>

      {statusOpen && (

        <StatusOptionsPanel
          options={options}
          onAdd={addStatus}
          onToggle={toggleStatus}
          onClose={() => setStatusOpen(false)}
        />

      )}

      {/* Avisos mensais */}

      {entriesLoaded &&
        (blankCount > 0 || differentCount > 0) && (

          <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">

            {blankCount > 0 && (

              <p>
                {blankCount} lançamento(s) com valor em branco.
              </p>

            )}

            {differentCount > 0 && (

              <p>
                {differentCount} lançamento(s) com diferença de pelo
                menos 30% em relação ao valor padrão.
              </p>

            )}

            Confira os valores antes de exportar.

          </div>

        )}

      {/* Cabeçalho da lista */}

      <div className="mb-2 hidden grid-cols-[minmax(0,1fr)_160px_180px_40px] gap-3 px-4 text-xs font-semibold text-slate-500 md:grid">

        <span>FUNCIONÁRIO</span>
        <span>VALOR DO MÊS</span>
        <span>SITUAÇÃO</span>
        <span className="sr-only">Ações</span>

      </div>

      <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">

        {!selected && (

          <p className="p-8 text-center text-sm text-slate-500">
            Nenhuma competência criada.
          </p>

        )}

        {selected &&
          !entriesLoaded &&
          !currentEntryError && (

            <p className="p-8 text-center text-sm text-slate-500">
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
              onClick={() => {

                setEntryData(null)
                setEntryError(null)

                setEntryReload(previous => previous + 1)

              }}
              className="mt-3 rounded-full bg-campos-navy px-4 py-2 text-sm text-white"
            >
              Tentar novamente
            </button>

          </div>

        )}

        {entriesLoaded &&
          !currentEntryError &&
          filteredEntries.length === 0 && (

            <p className="p-8 text-center text-sm text-slate-500">

              {activeEntries.length === 0
                ? 'Nenhum funcionário incluído neste mês.'
                : 'Nenhum funcionário encontrado.'}

            </p>

          )}

        {entriesLoaded && !currentEntryError && (

          <ul className="divide-y divide-slate-200">

            {filteredEntries.map(entry => {

              const employee = employeeMap.get(
                entry.employee_id
              )

              if (!employee) {

                return (

                  <li
                    key={entry.id}
                    className="p-4 text-sm text-red-700"
                  >
                    Cadastro do funcionário não localizado.
                    Atualize a página.
                  </li>

                )

              }

              return (

                <MonthlyEntryRow
                  key={entry.id}
                  entry={entry}
                  employee={employee}
                  options={options}
                  onUpdate={patch =>
                    handleUpdate(entry, patch)
                  }
                />

              )

            })}

          </ul>

        )}

      </div>

      {selected && entriesLoaded && (

        <p className="mt-3 text-xs leading-5 text-slate-500">

          Editar valor ou situação aqui muda somente
          {' '}
          {competencyLabel(selected)}.
          Marcar férias, atestado ou afastamento não altera
          o valor automaticamente.

        </p>

      )}

      {/* Fora do mês */}

      {selected &&
        entriesLoaded &&
        outsideEmployees.length > 0 && (

          <section className="mt-7">

            <h2 className="text-lg font-semibold text-campos-navy">

              Fora deste mês ({outsideEmployees.length})

            </h2>

            <p className="mb-3 mt-1 text-sm text-slate-500">

              Funcionários removidos ou que ainda não foram
              incluídos neste mês.

            </p>

            <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-300 bg-white">

              {outsideEmployees.map(employee => {

                const entry = entryMap.get(employee.id)

                return (

                  <li
                    key={employee.id}
                    className="flex items-center justify-between gap-3 p-4"
                  >

                    <div className="min-w-0 flex-1">

                      <p className="break-words text-sm font-semibold">
                        {employee.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">

                        {entry?.removed
                          ? 'Tirado deste mês'
                          : 'Ainda não incluído'}

                        {entry?.removed &&
                          entry.amount !== null &&
                          ` · estava com ${formatBRL(entry.amount)}`}

                      </p>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void includeEmployee(employee)
                      }
                      disabled={outsideBusy !== null}
                      className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300 px-3 py-2 text-xs font-medium text-campos-navy"
                    >

                      {entry?.removed
                        ? <RotateCcw size={15} />
                        : <Plus size={15} />}

                      {outsideBusy === employee.id
                        ? 'Aguarde...'
                        : entry?.removed
                          ? 'Restaurar'
                          : 'Incluir'}

                    </button>

                  </li>

                )

              })}

            </ul>

          </section>

        )}

      {/* Modal */}

      {modalOpen && (

        <NewCompetencyModal
          competencies={competencies}
          onCreate={handleCreate}
          onClose={() => setModalOpen(false)}
        />

      )}

    </section>

  )
}   
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'

import {
  Search,
  Plus,
  Pencil,
  Power,
  Check,
  RotateCcw,
  AlertTriangle
} from 'lucide-react'

import EmployeeForm from '../components/EmployeeForm'

import {
  listEmployees,
  createEmployee,
  updateEmployee,
  setEmployeeActive,
  confirmEmployeeDefault
} from '../services/employeeService'

import type {
  Employee,
  EmployeeInput
} from '../types/employee'

import { formatBRL } from '../utils/money'

type Filter =
  | 'all'
  | 'active'
  | 'vt'
  | 'no-vt'
  | 'inactive'
  | 'review'

function normalizarNome(value: string) {

  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim()

}

function needsReview(employee: Employee) {

  return (
    employee.active &&
    employee.receives_vt &&
    (
      employee.needs_default_review ||
      employee.default_amount === null
    )
  )

}

export default function Funcionarios() {

  const { setReviewCount } = useOutletContext<{
    setReviewCount: (value: number) => void
  }>()

  const [employees, setEmployees] = useState<Employee[]>([])

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const [formOpen, setFormOpen] = useState(false)

  const [editing, setEditing] = useState<Employee | null>(
    null
  )

  const [changingId, setChangingId] = useState<string | null>(
    null
  )

  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {

    let ativo = true

    listEmployees()
      .then(data => {

        if (ativo) {
          setEmployees(data)
        }

      })
      .catch(error => {

        if (ativo) {

          setLoadError(
            error instanceof Error
              ? error.message
              : 'Erro ao carregar funcionários.'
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

  }, [reload])

  const activeCount = employees.filter(
    employee => employee.active
  ).length

  const receivesCount = employees.filter(
    employee =>
      employee.active &&
      employee.receives_vt
  ).length

  const noVtCount = employees.filter(
    employee =>
      employee.active &&
      !employee.receives_vt
  ).length

  const inactiveCount = employees.filter(
    employee => !employee.active
  ).length

  const reviewCount = employees.filter(needsReview).length

  useEffect(() => {

    if (!loading && !loadError) {
      setReviewCount(reviewCount)
    }

  }, [
    loading,
    loadError,
    reviewCount,
    setReviewCount
  ])

  const filters: {
    value: Filter
    label: string
    count: number
  }[] = [

    {
      value: 'all',
      label: 'Todos',
      count: employees.length
    },

    {
      value: 'active',
      label: 'Ativos',
      count: activeCount
    },

    {
      value: 'vt',
      label: 'Recebe VT',
      count: receivesCount
    },

    {
      value: 'no-vt',
      label: 'Não recebe',
      count: noVtCount
    },

    {
      value: 'inactive',
      label: 'Inativos',
      count: inactiveCount
    },

    {
      value: 'review',
      label: 'Conferir padrão',
      count: reviewCount
    }

  ]

  function recarregar() {

    setLoadError('')
    setLoading(true)
    setReload(previous => previous + 1)

  }

  function abrirFormulario(employee: Employee | null) {

    setEditing(employee)
    setFormOpen(true)
    setNotice('')
    setActionError('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })

  }

  function fecharFormulario() {

    setFormOpen(false)
    setEditing(null)

  }

  function atualizarNaLista(employee: Employee) {

    setEmployees(previous =>
      previous.map(item =>
        item.id === employee.id
          ? employee
          : item
      )
    )

  }

  async function salvarFuncionario(input: EmployeeInput) {

    if (editing) {

      const updated = await updateEmployee(
        editing.id,
        input
      )

      atualizarNaLista(updated)

      setNotice('Funcionário atualizado com sucesso.')

    } else {

      const created = await createEmployee(input)

      setEmployees(previous => [...previous, created])

      setNotice('Funcionário cadastrado com sucesso.')

    }

    fecharFormulario()

  }

  async function alterarStatus(employee: Employee) {

    const confirmed = window.confirm(
      employee.active
        ? `Inativar ${employee.name}? O histórico será preservado.`
        : `Reativar ${employee.name}?`
    )

    if (!confirmed) {
      return
    }

    setChangingId(employee.id)
    setNotice('')
    setActionError('')

    try {

      const updated = await setEmployeeActive(
        employee.id,
        !employee.active
      )

      atualizarNaLista(updated)

      setNotice(
        updated.active
          ? 'Funcionário reativado.'
          : 'Funcionário inativado.'
      )

    } catch (error) {

      setActionError(
        error instanceof Error
          ? error.message
          : 'Erro ao alterar status.'
      )

    } finally {

      setChangingId(null)

    }

  }

  async function confirmarValor(employee: Employee) {
    if (employee.default_amount === null) return

    const confirmed = window.confirm(
      `Confirmar ${formatBRL(employee.default_amount)} como o valor padrão de ${employee.name}?`
    )

    if (!confirmed) {
      return
    }

    setChangingId(employee.id)
    setNotice('')
    setActionError('')

    try {

      const updated = await confirmEmployeeDefault(
        employee.id
      )

      atualizarNaLista(updated)

      setNotice('Valor padrão confirmado.')

    } catch (error) {

      setActionError(
        error instanceof Error
          ? error.message
          : 'Erro ao confirmar valor.'
      )

    } finally {

      setChangingId(null)

    }

  }

  const filteredEmployees = employees
    .filter(employee => {

      if (
        !normalizarNome(employee.name)
          .includes(normalizarNome(search))
      ) {
        return false
      }

      switch (filter) {

        case 'active':
          return employee.active

        case 'vt':
          return (
            employee.active &&
            employee.receives_vt
          )

        case 'no-vt':
          return (
            employee.active &&
            !employee.receives_vt
          )

        case 'inactive':
          return !employee.active

        case 'review':
          return needsReview(employee)

        default:
          return true

      }

    })
    .sort((a, b) =>
      a.name.localeCompare(
        b.name,
        'pt-BR',
        { sensitivity: 'base' }
      )
    )

  return (

    <section>

      {/* Cabeçalho */}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">

        <div className="max-w-xl">

          <h1 className="text-2xl font-bold text-campos-navy">
            Cadastro de funcionários
          </h1>

          <p className="mt-1 text-sm leading-6 text-slate-500">

            Quem recebe vale-transporte e o valor padrão de cada pessoa.
            Quem sai da empresa é <strong>inativado</strong>,
            nunca apagado.

          </p>

        </div>

        <button
          type="button"
          onClick={() => abrirFormulario(null)}
          disabled={
            loading ||
            Boolean(loadError) ||
            formOpen ||
            changingId !== null
          }
          className="flex shrink-0 items-center justify-center gap-2 rounded-full bg-campos-navy px-5 py-2.5 text-sm font-semibold text-white"
        >
          <Plus size={18} />

          Novo funcionário

        </button>

      </div>

      {/* Aviso de conferência */}

      {!loading &&
        !loadError &&
        reviewCount > 0 && (

          <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-[#faf2e1] p-4 text-sm leading-6 text-amber-900">

            <AlertTriangle
              size={19}
              className="mt-1 shrink-0"
            />

            <p>

              <strong>
                {reviewCount} valores padrão para conferir.
              </strong>

              {' '}

              Verifique se os valores cadastrados correspondem ao valor
              normal de cada funcionário antes de gerar o próximo mês.

            </p>

          </div>

        )}

      {/* Mensagens */}

      {notice && (

        <div
          role="status"
          className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-700"
        >
          {notice}
        </div>

      )}

      {actionError && (

        <div
          role="alert"
          className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {actionError}
        </div>

      )}

      {/* Formulário */}

      {formOpen && (

        <EmployeeForm
          key={editing?.id ?? 'new'}
          employee={editing}
          onSave={salvarFuncionario}
          onCancel={fecharFormulario}
        />

      )}

      {/* Busca */}

      <div className="mb-2 flex items-center rounded-full border border-slate-300 bg-white px-3">

        <Search
          size={18}
          className="shrink-0 text-slate-500"
        />

        <input
          type="search"
          aria-label="Buscar funcionário"
          value={search}
          onChange={event =>
            setSearch(event.target.value)
          }
          placeholder="Buscar no cadastro..."
          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"
        />

      </div>

      {/* Filtros */}

      <div className="mb-3 flex flex-wrap gap-1.5">

        {filters.map(item => (

          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`rounded-full border px-3 py-2 text-sm font-medium transition ${
              filter === item.value
                ? 'border-campos-navy bg-campos-navy text-white'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
            }`}
          >

            {item.label} ({loading ? '—' : item.count})

          </button>

        ))}

      </div>

      {/* Lista de funcionários */}

      <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">

        {loading && (

          <div className="p-8 text-center text-sm text-slate-500">
            Carregando funcionários...
          </div>

        )}

        {!loading && loadError && (

          <div className="p-6 text-center">

            <p role="alert" className="text-sm text-red-700">
              {loadError}
            </p>

            <button
              type="button"
              onClick={recarregar}
              className="mt-3 rounded-full bg-campos-navy px-4 py-2 text-sm text-white"
            >
              Tentar novamente
            </button>

          </div>

        )}

        {!loading &&
          !loadError &&
          filteredEmployees.length === 0 && (

            <div className="p-8 text-center text-sm text-slate-500">

              {employees.length === 0
                ? 'Nenhum funcionário cadastrado.'
                : 'Nenhum funcionário encontrado.'}

            </div>

          )}

        {!loading && !loadError && (

          <ul className="divide-y divide-slate-200">

            {filteredEmployees.map(employee => (

              <li
                key={employee.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >

                {/* Informações */}

                <div className="min-w-0 flex-1">

                  <p className={`break-words text-sm font-semibold ${
                    employee.active
                      ? 'text-campos-navy'
                      : 'text-slate-400'
                  }`}>

                    {employee.name}

                  </p>

                  <p className="mt-0.5 text-xs leading-5 text-slate-500">

                    {employee.receives_vt
                      ? 'Recebe VT'
                      : 'Não recebe VT'}

                    {' · '}

                    {employee.default_amount === null
                      ? 'sem valor padrão'
                      : `padrão ${formatBRL(employee.default_amount)}`}

                    {!employee.active && ' · inativo'}

                  </p>

                  {/* Selos */}

                  {(
                    needsReview(employee) ||
                    (
                      employee.receives_vt &&
                      employee.default_amount === null
                    )
                  ) && (

                    <div className="mt-1.5 flex flex-wrap gap-1.5">

                      {needsReview(employee) && (

                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                          Conferir padrão
                        </span>

                      )}

                      {employee.default_amount === null && (

                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                          Sem valor padrão
                        </span>

                      )}

                    </div>

                  )}

                </div>

                {/* Ações */}

                <div className="flex shrink-0 items-center gap-1 sm:gap-2">

                  {needsReview(employee) &&
                    employee.default_amount !== null &&
                    employee.needs_default_review && (

                      <button
                        type="button"
                        onClick={() =>
                          confirmarValor(employee)
                        }
                        disabled={
                          formOpen ||
                          changingId !== null
                        }
                        title="Confirmar valor padrão"
                        aria-label={`Confirmar valor padrão de ${employee.name}`}
                        className="flex size-10 items-center justify-center rounded-full text-green-700 hover:bg-green-50"
                      >
                        <Check size={18} />
                      </button>

                    )}

                  <button
                    type="button"
                    onClick={() =>
                      alterarStatus(employee)
                    }
                    disabled={
                      formOpen ||
                      changingId !== null
                    }
                    title={
                      employee.active
                        ? 'Inativar funcionário'
                        : 'Reativar funcionário'
                    }
                    aria-label={
                      employee.active
                        ? `Inativar ${employee.name}`
                        : `Reativar ${employee.name}`
                    }
                    className="flex size-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                  >

                    {employee.active
                      ? <Power size={17} />
                      : <RotateCcw size={17} />}

                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      abrirFormulario(employee)
                    }
                    disabled={
                      formOpen ||
                      changingId !== null
                    }
                    title="Editar funcionário"
                    aria-label={`Editar ${employee.name}`}
                    className="flex size-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                  >
                    <Pencil size={17} />
                  </button>

                </div>

              </li>

            ))}

          </ul>

        )}

      </div>

    </section>

  )
}

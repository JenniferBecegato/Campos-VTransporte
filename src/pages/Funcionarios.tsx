import { useFeedback } from '../hooks/useFeedback'
import {
  useEffect,
  useRef,
  useState
} from 'react'

import {
  useSearchParams
} from 'react-router'

import {

  Search,
  Plus,
  Pencil,
  Trash2,
  Power,
  X,
  Check,
  Building2

} from 'lucide-react'

import EmployeeForm from '../components/EmployeeForm'

import {

  listEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  setEmployeeActive

} from '../services/employeeService'

import type {

  Employee,
  EmployeeInput

} from '../types/employee'

import {

  COMPANIES,
  COMPANY_NAMES,
  type CompanyId

} from '../types/company'

import {

  formatBRL

} from '../utils/money'

type Filter =

  | 'all'

  | 'active'

  | 'vt'

  | 'no-vt'

  | 'inactive'

interface FormState {

  companyId: CompanyId

  employee: Employee | null

}

function normalizarNome(value: string) {

  return value

    .normalize('NFD')

    .replace(/[\u0300-\u036f]/g, '')

    .toLocaleLowerCase('pt-BR')

    .trim()

}

export default function Funcionarios() {

  const [searchParams, setSearchParams] =
    useSearchParams()

  /*
   * Empresa selecionada.
   */

  const companyId: CompanyId =

    searchParams.get('empresa') === '2'

      ? 2

      : 1

  /*
   * Funcionários separados por empresa.
   */

  const [employeesByCompany, setEmployeesByCompany] =

    useState<Record<CompanyId, Employee[]>>({

      1: [],

      2: []

    })

  const [loading, setLoading] =
    useState(true)

  const [loadError, setLoadError] =
    useState('')

  const [reload, setReload] =
    useState(0)

  const [search, setSearch] =
    useState('')

  const [filter, setFilter] =
    useState<Filter>('all')

  /*
   * Estado do modal.
   */

  const [form, setForm] =
    useState<FormState | null>(null)

  const formOpen =
    form !== null

  const [changingId, setChangingId] =
    useState<string | null>(null)

  const { feedback, notify } = useFeedback()
  const [confirmation, setConfirmation] = useState<{
    employee: Employee
    action: 'delete' | 'status'
  } | null>(null)
  const confirmationDialog = useRef<HTMLDialogElement>(null)
  const target = confirmation?.employee
  const deleting = confirmation?.action === 'delete'
  const destructive = deleting || target?.active
  const actionLabel = deleting ? 'Excluir' : target?.active ? 'Inativar' : 'Reativar'

  useEffect(() => {
    if (confirmation) confirmationDialog.current?.showModal()
  }, [confirmation])

  const [actionError, setActionError] =
    useState('')

  /*
   * Dados da empresa selecionada.
   */

  const employees =
    employeesByCompany[companyId]

  const isDrugStore =
    companyId === 2

  const primaryClass =
    isDrugStore

      ? 'bg-campos-gold text-campos-navy'

      : 'bg-campos-navy text-white'

  /*
   * Buscar funcionários.
   */

  useEffect(() => {

    let ativo = true

    Promise.all([

      listEmployees(1),

      listEmployees(2)

    ])

      .then(([orlando, drugStore]) => {

        if (!ativo) return

        if (

          orlando.some(
            employee => employee.company_id !== 1
          ) ||

          drugStore.some(
            employee => employee.company_id !== 2
          )

        ) {

          throw new Error(

            'Foram encontrados funcionários de outra empresa.'

          )

        }

        setEmployeesByCompany({

          1: orlando,

          2: drugStore

        })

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

  /*
   * Filtros da listagem.
   */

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

      count: employees.filter(

        employee => employee.active

      ).length

    },

    {

      value: 'vt',

      label: 'Recebe VT',

      count: employees.filter(

        employee =>

          employee.active &&

          employee.receives_vt

      ).length

    },

    {

      value: 'no-vt',

      label: 'Não recebe',

      count: employees.filter(

        employee =>

          employee.active &&

          !employee.receives_vt

      ).length

    },

    {

      value: 'inactive',

      label: 'Inativos',

      count: employees.filter(

        employee => !employee.active

      ).length

    }

  ]

  /*
   * Alternar entre as empresas.
   */

  function changeCompany(id: CompanyId) {

    if (

      formOpen ||

      changingId !== null ||

      id === companyId

    ) {

      return

    }

    setSearch('')

    setFilter('all')

    setActionError('')

    setSearchParams(

      {

        empresa: String(id)

      },

      {

        replace: true

      }

    )

  }

  /*
   * Recarregar os funcionários.
   */

  function recarregar() {

    setLoadError('')

    setLoading(true)

    setReload(

      previous => previous + 1

    )

  }

  /*
   * Abrir modal de cadastro ou edição.
   */

  function abrirFormulario(

    employee: Employee | null

  ) {

    if (

      formOpen ||

      changingId !== null

    ) {

      return

    }

    setForm({

      companyId:
        employee?.company_id ?? companyId,

      employee

    })

    setActionError('')

  }

  /*
   * Fechar modal.
   */

  function fecharFormulario() {

    setForm(null)

  }

  /*
   * Atualizar um funcionário na listagem.
   */

  function atualizarNaLista(

    employee: Employee

  ) {

    setEmployeesByCompany(previous => ({

      ...previous,

      [employee.company_id]:

        previous[employee.company_id].map(

          item =>

            item.id === employee.id

              ? employee

              : item

        )

    }))

  }

  /*
   * Cadastrar ou editar funcionário.
   */

  async function salvarFuncionario(

    input: EmployeeInput

  ) {

    if (!form) {

      throw new Error(

        'Nenhum formulário de funcionário está aberto.'

      )

    }

    const targetCompanyId =
      form.companyId

    if (form.employee) {

      const updated = await updateEmployee(

        form.employee.id,

        input,

        targetCompanyId

      )

      atualizarNaLista(updated)
      notify({ message: 'Alteração feita com sucesso.' })

    } else {

      const created = await createEmployee(

        input,

        targetCompanyId

      )

      setEmployeesByCompany(previous => ({

        ...previous,

        [created.company_id]: [

          ...previous[created.company_id],

          created

        ]

      }))

      notify({ message: 'Cadastro feito com sucesso.' })

    }

    fecharFormulario()

  }

  /*
   * Inativar ou reativar funcionário.
   */

  async function excluirCadastro(employee: Employee) {

    setChangingId(employee.id)
    setActionError('')
    try {
      await deleteEmployee(employee.id, employee.company_id)
      setEmployeesByCompany(previous => ({
        ...previous,
        [employee.company_id]: previous[employee.company_id].filter(item => item.id !== employee.id)
      }))
      notify({ message: 'Exclusão feita com sucesso.' })
    } catch {
      notify({ error: true, message: 'Falha ao excluir cadastro' })
    } finally {
      setChangingId(null)
    }
  }

  async function alterarStatus(

    employee: Employee

  ) {

    setChangingId(employee.id)

    setActionError('')

    try {

      const updated =
        await setEmployeeActive(

          employee.id,

          !employee.active,

          employee.company_id

        )

      atualizarNaLista(updated)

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

  /*
   * Aplicar busca e filtros.
   */

  const filteredEmployees = employees

    .filter(employee => {

      if (

        !normalizarNome(employee.name)

          .includes(

            normalizarNome(search)

          )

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

        default:

          return true

      }

    })

    .sort((a, b) =>

      a.name.localeCompare(

        b.name,

        'pt-BR',

        {

          sensitivity: 'base'

        }

      )

    )

  return (

    <section>
      {feedback}

      <h1 className="mb-4 text-2xl font-bold text-campos-navy">

        Cadastro de funcionários

      </h1>

      {/* Seleção da empresa */}

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">

        {COMPANIES.map(company => (

          <button

            key={company.id}

            type="button"

            aria-pressed={
              companyId === company.id
            }

            onClick={() =>
              changeCompany(company.id)
            }

            disabled={

              formOpen ||

              changingId !== null

            }

            className={`rounded-xl p-5 text-left transition ${

              company.id === 1

                ? 'bg-campos-navy text-white'

                : 'bg-campos-gold text-campos-navy'

            } ${

              companyId === company.id

                ? 'ring-2 ring-campos-navy ring-offset-2 ring-offset-campos-light'

                : 'opacity-80 hover:opacity-100'

            }`}

          >

            <div className="flex items-start justify-between">

              <Building2 size={22} />

              {companyId === company.id && (

                <Check size={20} />

              )}

            </div>

            <p className="mt-3 text-lg font-bold">

              {company.name}

            </p>

            <p className="mt-1 text-sm">

              {loading || loadError

                ? '—'

                : employeesByCompany[company.id].length

              }

              {' '}funcionários

            </p>

          </button>

        ))}

      </div>

      {/* Cabeçalho da empresa selecionada */}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        <div>

          <h2 className="text-xl font-semibold text-campos-navy">

            Funcionários — {COMPANY_NAMES[companyId]}

          </h2>

          <p className="mt-1 text-sm text-slate-500">

            Cadastro e valores padrão desta empresa.

          </p>

        </div>

        <button

          type="button"

          onClick={() =>
            abrirFormulario(null)
          }

          disabled={

            loading ||

            Boolean(loadError) ||

            formOpen ||

            changingId !== null

          }

          className={`flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-50 ${primaryClass}`}

        >

          <Plus size={18} />

          Novo funcionário

        </button>

      </div>

      {/* Mensagens */}

      {actionError && (

        <div

          role="alert"

          className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"

        >

          {actionError}

        </div>

      )}

      {/* Campo de busca */}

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

          placeholder={`Buscar na ${COMPANY_NAMES[companyId]}...`}

          className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"

        />

      </div>

      {/* Filtros */}

      <div className="mb-3 flex flex-wrap gap-1.5">

        {filters.map(item => (

          <button

            key={item.value}

            type="button"

            aria-pressed={
              filter === item.value
            }

            onClick={() =>
              setFilter(item.value)
            }

            className={`rounded-full border px-3 py-2 text-sm font-medium transition ${

              filter === item.value

                ? `${primaryClass} border-transparent`

                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'

            }`}

          >

            {item.label} (

            {loading || loadError

              ? '—'

              : item.count

            }

            )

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

            <p

              role="alert"

              className="text-sm text-red-700"

            >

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

                ? 'Nenhum funcionário cadastrado nesta empresa.'

                : 'Nenhum funcionário encontrado.'

              }

            </div>

          )}

        {!loading && !loadError && (

          <ul className="divide-y divide-slate-200">

            {filteredEmployees.map(employee => (

              <li

                key={employee.id}

                className="flex items-center justify-between gap-3 px-4 py-3"

              >

                {/* Nome e informações */}

                <div className="min-w-0 flex-1">

                  <p className={`break-words text-sm font-semibold ${

                    employee.active

                      ? 'text-campos-navy'

                      : 'text-slate-400'

                  }`}>

                    {employee.name}

                  </p>

                  <p className="mt-0.5 break-words text-xs leading-5 text-slate-500">

                    {employee.receives_vt

                      ? 'Recebe VT'

                      : 'Não recebe VT'

                    }

                    {' · '}

                    {employee.default_amount === null

                      ? 'Sem valor informado'

                      : `Padrão ${formatBRL(employee.default_amount)}`

                    }

                    {!employee.active &&

                      ' · Inativo'

                    }

                  </p>

                </div>

                {/* Ações */}

                <div className="flex shrink-0 items-center gap-1 sm:gap-2">

                  {/* Inativar ou reativar */}

                  <button

                    type="button"

                    onClick={() =>

                      setConfirmation({ employee, action: 'status' })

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

                    className={`flex size-10 items-center justify-center rounded-full disabled:opacity-50 ${
                      employee.active
                        ? 'text-green-700 hover:bg-green-50'
                        : 'text-red-600 hover:bg-red-50'
                    }`}

                  >

                    <Power size={17} />

                  </button>

                  {/* Editar */}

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

                    className="flex size-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50"

                  >

                    <Pencil size={17} />

                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmation({ employee, action: 'delete' })}
                    disabled={changingId !== null}
                    title="Excluir cadastro"
                    aria-label={`Excluir cadastro de ${employee.name}`}
                    className="flex size-10 items-center justify-center rounded-full text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 size={17} />
                  </button>

                </div>

              </li>

            ))}

          </ul>

        )}

      </div>

      <dialog
        ref={confirmationDialog}
        aria-labelledby="status-title"
        aria-describedby="status-description"
        onClose={() => setConfirmation(null)}
        className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-2xl bg-white p-6 text-campos-navy shadow-2xl backdrop:bg-slate-950/45 backdrop:backdrop-blur-sm"
      >
        {target && (
          <form method="dialog" className="text-center">
            <button aria-label="Fechar" className="absolute right-3 top-3 rounded-full p-2 text-slate-500 hover:bg-slate-100">
              <X size={18} />
            </button>
            <div className={`mx-auto mb-4 grid size-14 place-items-center rounded-full ${destructive ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>
              {deleting ? <Trash2 size={26} /> : <Power size={26} />}
            </div>
            <h2 id="status-title" className="text-xl font-bold">
              {deleting ? 'Excluir cadastro?' : `${actionLabel} funcionário?`}
            </h2>
            <div id="status-description" className="mt-2 text-sm">
              <p className="break-words font-semibold">{target.name}</p>
              {deleting && <p className="mt-1 text-slate-500">{COMPANY_NAMES[target.company_id]}</p>}
              <p className="mt-3 leading-6 text-slate-600">
                {deleting
                  ? 'A exclusão é permanente e não pode ser desfeita.'
                  : target.active
                  ? 'O histórico será preservado. Você poderá reativar o cadastro a qualquer momento.'
                  : 'O cadastro voltará à lista de funcionários ativos.'}
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 text-sm font-semibold">
              <button autoFocus className="rounded-full border border-slate-300 py-3 hover:bg-slate-50">Cancelar</button>
              <button
                onClick={() => void (deleting ? excluirCadastro(target) : alterarStatus(target))}
                className={`rounded-full py-3 text-white ${destructive ? 'bg-red-600 hover:bg-red-700' : 'bg-green-700 hover:bg-green-800'}`}
              >
                {actionLabel}
              </button>
            </div>
          </form>
        )}
      </dialog>

      {/* Modal de cadastro ou edição */}

      {form && (

        <EmployeeForm

          key={`${form.companyId}-${form.employee?.id ?? 'new'}`}

          companyId={form.companyId}

          employee={form.employee}

          onSave={salvarFuncionario}

          onCancel={fecharFormulario}

        />

      )}

    </section>

  )

}

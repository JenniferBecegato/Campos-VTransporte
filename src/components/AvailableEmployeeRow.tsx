import {
  useState
} from 'react'

import {
  UserPlus
} from 'lucide-react'

import type {
  Employee
} from '../types/employee'

import type {

  MonthlyEntry,

  StatusOption

} from '../types/competency'

import {

  formatBRL,

  formatAmountInput,

  parseAmountInput

} from '../utils/money'

interface AvailableEmployeeRowProps {

  employee: Employee

  entry?: MonthlyEntry

  options: StatusOption[]

  disabled?: boolean

  onAdd: (

    amount: number | null,

    status: string | null

  ) => Promise<void>

}

export default function AvailableEmployeeRow({

  employee,

  entry,

  options,

  disabled = false,

  onAdd

}: AvailableEmployeeRowProps) {

  /*
   * Caso exista um lançamento de origem,
   * preservar o valor daquele lançamento.
   *
   * Caso contrário, utilizar o valor padrão.
   */

  const initialAmount =

    entry

      ? entry.amount

      : employee.default_amount

  const [amount, setAmount] = useState(

    formatAmountInput(initialAmount)

  )

  const [status, setStatus] = useState(

    entry?.status ?? ''

  )

  const [saving, setSaving] =
    useState(false)

  const [error, setError] =
    useState('')

  /*
   * Situações disponíveis.
   */

  const activeOptions = options

    .filter(option =>

      option.active &&

      option.label.trim() !== ''

    )

    .sort((a, b) =>

      a.sort_order - b.sort_order

    )

  /*
   * Preservar uma situação antiga,
   * mesmo se ela tiver sido inativada.
   */

  const hasCurrentStatus = activeOptions.some(

    option => option.label === status

  )

  /*
   * Formatar valor ao sair do campo.
   */

  function formatarValor() {

    if (!amount.trim()) {

      setAmount('')

      return

    }

    try {

      const parsed =
        parseAmountInput(amount)

      setAmount(

        formatAmountInput(parsed)

      )

    } catch {

      // O valor será validado antes da inclusão.

    }

  }

  /*
   * Adicionar funcionário ao mês.
   */

  async function handleAdd() {

    if (saving || disabled) return

    setSaving(true)

    setError('')

    try {

      const parsedAmount =

        amount.trim() === ''

          ? null

          : parseAmountInput(amount)

      const selectedStatus =

        status.trim() === ''

          ? null

          : status

      await onAdd(

        parsedAmount,

        selectedStatus

      )

    } catch (error) {

      setError(

        error instanceof Error

          ? error.message

          : 'Não foi possível adicionar o funcionário.'

      )

    } finally {

      setSaving(false)

    }

  }

  return (

    <li className="px-4 py-3">

      <div className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_160px_180px_40px]">

        {/* Nome do funcionário */}

        <div className="min-w-0">

          <p className="break-words text-sm font-semibold text-campos-navy">

            {employee.name}

          </p>

          <p className="mt-1 text-xs text-slate-500">

            {employee.default_amount === null

              ? 'Sem valor padrão'

              : `Padrão ${formatBRL(employee.default_amount)}`

            }

          </p>

          {!employee.active && (

            <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">

              Inativo no cadastro

            </span>

          )}

        </div>

        {/* Valor editável */}

        <div className="min-w-0">

          <label className="mb-1 block text-xs text-slate-500 md:hidden">

            Valor do mês

          </label>

          <div className="flex items-center rounded-lg border border-slate-300 bg-white focus-within:border-campos-navy">

            <span className="px-3 text-sm text-slate-500">

              R$

            </span>

            <input

              type="text"

              inputMode="decimal"

              value={amount}

              onChange={event =>

                setAmount(event.target.value)

              }

              onBlur={formatarValor}

              disabled={saving || disabled}

              placeholder=""

              aria-label={`Valor do mês de ${employee.name}`}

              className="min-w-0 w-full bg-transparent px-3 py-2.5 text-right text-sm font-semibold text-campos-navy outline-none"

            />

          </div>

        </div>

        {/* Situação */}

        <div className="min-w-0">

          <label className="mb-1 block text-xs text-slate-500 md:hidden">

            Situação

          </label>

          <select

            value={status}

            onChange={event =>

              setStatus(event.target.value)

            }

            disabled={saving || disabled}

            aria-label={`Situação de ${employee.name}`}

            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-campos-navy outline-none focus:border-campos-navy"

          >

            <option value="">

              — normal —

            </option>

            {status && !hasCurrentStatus && (

              <option value={status}>

                {status} (inativa)

              </option>

            )}

            {activeOptions.map(option => (

              <option

                key={option.id}

                value={option.label}

              >

                {option.label}

              </option>

            ))}

          </select>

        </div>

        {/* Botão adicionar */}

        <button

          type="button"

          onClick={() =>

            void handleAdd()

          }

          disabled={saving || disabled}

          title="Adicionar funcionário ao mês"

          aria-label={`Adicionar ${employee.name} ao mês`}

          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-green-50 text-sm font-semibold text-green-700 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-50 md:size-10 md:rounded-full"

        >

          <UserPlus size={18} />

          <span className="md:hidden">

            {saving

              ? 'Adicionando...'

              : 'Adicionar'

            }

          </span>

        </button>

      </div>

      {/* Erro individual */}

      {error && (

        <p

          role="alert"

          className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-700"

        >

          {error}

        </p>

      )}

    </li>

  )

}
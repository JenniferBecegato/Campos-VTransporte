import StatusField from './StatusField'
import { useRef, useState } from 'react'
import { UserMinus, AlertTriangle, X } from 'lucide-react'

import type { Employee } from '../types/employee'

import type {
  MonthlyEntry,
  MonthlyEntryPatch,
  StatusOption
} from '../types/competency'

import {
  formatBRL,
  formatAmountInput,
  parseAmountInput
} from '../utils/money'

import {
  hasAmountDifference
} from '../utils/competency'

interface Props {
  entry: MonthlyEntry
  employee: Employee
  options: StatusOption[]
  onUpdate: (patch: MonthlyEntryPatch) => Promise<void>
}

export default function MonthlyEntryRow({
  entry,
  employee,
  options,
  onUpdate
}: Props) {

  const [draft, setDraft] = useState(
    formatAmountInput(entry.amount)
  )

  const [savingAmount, setSavingAmount] = useState(false)
  const [savingStatus, setSavingStatus] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')

  const differentAmount = hasAmountDifference(
    entry.amount,
    employee.default_amount
  )

  async function saveAmount() {

    setError('')

    try {

      const amount = parseAmountInput(draft)

      if (amount === entry.amount) {

        setDraft(formatAmountInput(amount))

        return

      }

      setSavingAmount(true)

      await onUpdate({ amount })

      setDraft(formatAmountInput(amount))

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'Erro ao salvar valor.'
      )

    } finally {

      setSavingAmount(false)

    }

  }

  async function saveStatus(status: string) {

    setSavingStatus(true)
    setError('')

    try {

      await onUpdate({
        status: status === '' ? null : status
      })

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'Erro ao alterar situação.'
      )

    } finally {

      setSavingStatus(false)

    }

  }

  const removalDialog = useRef<HTMLDialogElement>(null)

  async function removeEmployee() {
    removalDialog.current?.close()

    setRemoving(true)
    setError('')

    try {

      await onUpdate({ removed: true })

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'Erro ao remover lançamento.'
      )

    } finally {

      setRemoving(false)

    }

  }

  return (

    <li className="grid grid-cols-2 items-center gap-3 px-4 py-3 even:bg-white odd:bg-[#f3f6f8] md:grid-cols-[minmax(0,1fr)_132px_160px_40px]">

      {/* Nome */}

      <div className="order-1 min-w-0">

        <p className="break-words text-sm font-semibold text-campos-navy">
          {employee.name}
        </p>

        <p className="mt-1 text-xs text-slate-500">

          {employee.default_amount === null
            ? 'Sem valor padrão no cadastro'
            : `Padrão ${formatBRL(employee.default_amount)}`}

          {!employee.active && ' · inativo no cadastro'}

        </p>

        {employee.needs_default_review && (

          <p className="mt-1 text-xs text-amber-800">
            Conferir valor padrão
          </p>

        )}

        {entry.amount === null && (

          <p className="mt-1 text-xs text-amber-800">
            Valor em branco
          </p>

        )}

        {differentAmount && (

          <div className="mt-1 flex items-center gap-1 text-xs text-amber-800">

            <AlertTriangle size={13} />

            Valor diferente do padrão

          </div>

        )}

      </div>

      {/* Valor */}

      <div className="order-3 min-w-0 md:order-2">

        <label className="mb-1 block text-xs text-slate-500 md:hidden">
          Valor do mês
        </label>

        <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5">

          <span className="text-sm text-slate-500">
            R$
          </span>

          <input
            type="text"
            inputMode="decimal"
            aria-label={`Valor mensal de ${employee.name}`}
            value={draft}
            onChange={event =>
              setDraft(event.target.value)
            }
            onBlur={() => void saveAmount()}
            onKeyDown={event => {

              if (event.key === 'Enter') {

                event.preventDefault()
                event.currentTarget.blur()

              }

            }}
            disabled={savingAmount || removing}
            className="min-w-0 w-full bg-transparent py-2.5 text-center text-sm font-medium outline-none"
          />

        </div>

        {savingAmount && (

          <p className="mt-1 text-xs text-slate-500">
            Salvando...
          </p>

        )}

      </div>

      {/* Situação */}

      <div className="order-4 min-w-0 md:order-3">

        <label className="mb-1 block text-xs text-slate-500 md:hidden">
          Situação
        </label>

        <StatusField name={employee.name} value={entry.status ?? ''} options={options}
          disabled={savingStatus || removing} onCommit={saveStatus} />

        {savingStatus && (

          <p className="mt-1 text-xs text-slate-500">
            Salvando...
          </p>

        )}

      </div>

      {/* Remover somente do mês */}

      <button
        type="button"
        title="Tirar somente deste mês"
        aria-label={`Tirar ${employee.name} somente deste mês`}
        onClick={() => removalDialog.current?.showModal()}
        disabled={
          removing ||
          savingAmount ||
          savingStatus
        }
        className="order-2 flex size-10 items-center justify-center justify-self-end rounded-full text-slate-500 hover:bg-red-50 hover:text-red-700 md:order-4"
      >

        <UserMinus size={18} />

      </button>

      <dialog ref={removalDialog}
        aria-labelledby={`remove-title-${entry.id}`}
        aria-describedby={`remove-description-${entry.id}`}
        className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-2xl bg-white p-6 text-center text-campos-navy shadow-2xl backdrop:bg-slate-950/45 backdrop:backdrop-blur-sm">
        <button type="button" aria-label="Fechar" onClick={() => removalDialog.current?.close()}
          className="absolute right-3 top-3 rounded-full p-2 text-slate-500 hover:bg-slate-100">
          <X size={18} />
        </button>
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-red-50 text-red-600">
          <UserMinus size={26} />
        </div>
        <h2 id={`remove-title-${entry.id}`} className="text-xl font-bold">Remover deste mês?</h2>
        <div id={`remove-description-${entry.id}`} className="mt-2 text-sm">
          <p className="break-words font-semibold">{employee.name}</p>
          <p className="mt-3 leading-6 text-slate-600">
            Apenas o lançamento deste mês será removido. O cadastro e os outros meses serão mantidos.
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm font-semibold">
          <button type="button" autoFocus onClick={() => removalDialog.current?.close()}
            className="rounded-full border border-slate-300 py-3 hover:bg-slate-50">Cancelar</button>
          <button type="button" onClick={removeEmployee}
            className="rounded-full bg-red-600 py-3 text-white hover:bg-red-700">Remover</button>
        </div>
      </dialog>

      {error && (

        <p
          role="alert"
          className="order-last col-span-full rounded-lg bg-red-50 p-2 text-xs text-red-700"
        >
          {error}
        </p>

      )}

    </li>

  )
}

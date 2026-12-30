import { useState, type FormEvent } from 'react'

import type {
  Employee,
  EmployeeInput
} from '../types/employee'

import {
  formatAmountInput,
  parseAmountInput
} from '../utils/money'

interface EmployeeFormProps {
  employee: Employee | null
  onSave: (employee: EmployeeInput) => Promise<void>
  onCancel: () => void
}

export default function EmployeeForm({
  employee,
  onSave,
  onCancel
}: EmployeeFormProps) {

  const [name, setName] = useState(employee?.name ?? '')

  const [receivesVt, setReceivesVt] = useState(
    employee?.receives_vt ?? true
  )

  const [defaultAmount, setDefaultAmount] = useState(
    formatAmountInput(employee?.default_amount ?? null)
  )

  const [active, setActive] = useState(
    employee?.active ?? true
  )

  const [needsReview, setNeedsReview] = useState(
    employee?.needs_default_review ?? false
  )

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function formatarValor() {

    try {

      setDefaultAmount(
        formatAmountInput(
          parseAmountInput(defaultAmount)
        )
      )

    } catch {

      // O valor será validado ao salvar.

    }

  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault()

    setSaving(true)
    setError('')

    try {

      if (!name.trim()) {
        throw new Error('Informe o nome completo.')
      }

      await onSave({
        name: name.trim(),
        receives_vt: receivesVt,
        default_amount: parseAmountInput(defaultAmount),
        active,
        needs_default_review: needsReview
      })

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'Erro ao salvar funcionário.'
      )

    } finally {

      setSaving(false)

    }

  }

  return (

    <section className="mb-4 rounded-xl border border-slate-300 p-4">

      <h2 className="mb-4 text-sm font-bold text-campos-navy">

        {employee ? 'Editar funcionário' : 'Novo funcionário'}

      </h2>

      <form onSubmit={handleSubmit}>

        <fieldset
          disabled={saving}
          className="space-y-4"
        >

          <div>

            <label
              htmlFor="employee-name"
              className="mb-1.5 block text-xs font-medium text-slate-500"
            >
              Nome completo
            </label>

            <input
              id="employee-name"
              value={name}
              onChange={event =>
                setName(event.target.value)
              }
              placeholder="Nome completo"
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-campos-navy"
            />

          </div>

          <div className="grid gap-4 sm:grid-cols-2">

            <div>

              <label
                htmlFor="employee-amount"
                className="mb-1.5 block text-xs font-medium text-slate-500"
              >
                Valor padrão mensal
              </label>

              <div className="flex items-center rounded-lg border border-slate-300 bg-white">

                <span className="px-3 text-sm text-slate-500">
                  R$
                </span>

                <input
                  id="employee-amount"
                  type="text"
                  inputMode="decimal"
                  value={defaultAmount}
                  onChange={event =>
                    setDefaultAmount(event.target.value)
                  }
                  onBlur={formatarValor}
                  placeholder="Valor mensal"
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-right text-sm outline-none"
                />

              </div>

            </div>

            <div className="flex flex-col justify-center gap-2">

              <label className="flex items-center gap-2 text-sm">

                <input
                  type="checkbox"
                  checked={receivesVt}
                  onChange={event =>
                    setReceivesVt(event.target.checked)
                  }
                  className="size-4 accent-campos-navy"
                />

                Recebe vale-transporte

              </label>

              <label className="flex items-center gap-2 text-sm">

                <input
                  type="checkbox"
                  checked={active}
                  onChange={event =>
                    setActive(event.target.checked)
                  }
                  className="size-4 accent-campos-navy"
                />

                Ativo na empresa

              </label>

              <label className="flex items-center gap-2 text-sm text-amber-800">

                <input
                  type="checkbox"
                  checked={needsReview}
                  onChange={event =>
                    setNeedsReview(event.target.checked)
                  }
                  className="size-4 accent-campos-navy"
                />

                Conferir valor padrão

              </label>

            </div>

          </div>

        </fieldset>

        {error && (

          <div
            role="alert"
            className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>

        )}

        <div className="mt-4 flex flex-wrap gap-2">

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-campos-navy px-7 py-2.5 text-sm font-semibold text-white"
          >

            {saving
              ? 'Salvando...'
              : employee
                ? 'Salvar'
                : 'Cadastrar'}

          </button>

          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium"
          >
            Cancelar
          </button>

        </div>

      </form>

    </section>

  )
}
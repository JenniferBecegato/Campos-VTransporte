import { useFeedback } from '../hooks/useFeedback'
import {
  useEffect,
  useRef,
  useState,
  type FormEvent
} from 'react'

import {
  X,
  Building2
} from 'lucide-react'

import type {
  Employee,
  EmployeeInput
} from '../types/employee'

import {
  COMPANY_NAMES,
  type CompanyId
} from '../types/company'

import {
  formatAmountInput,
  parseAmountInput
} from '../utils/money'

interface EmployeeFormProps {

  companyId: CompanyId

  employee: Employee | null

  onSave: (
    employee: EmployeeInput
  ) => Promise<void>

  onCancel: () => void

}

export default function EmployeeForm({

  companyId,
  employee,
  onSave,
  onCancel

}: EmployeeFormProps) {

  const { feedback, notify } = useFeedback()
  const dialogRef =
    useRef<HTMLDialogElement>(null)

  const nameInputRef =
    useRef<HTMLInputElement>(null)

  const [name, setName] = useState(

    employee?.name ?? ''

  )

  const [receivesVt, setReceivesVt] = useState(

    employee?.receives_vt ?? true

  )

  const [defaultAmount, setDefaultAmount] = useState(

    formatAmountInput(
      employee?.default_amount ?? null
    )

  )

  const [active, setActive] = useState(

    employee?.active ?? true

  )

  const [saving, setSaving] =
    useState(false)

  const [error, setError] =
    useState('')

  const isDrugStore =
    companyId === 2

  const primaryClass =
    isDrugStore

      ? 'bg-campos-gold text-campos-navy'

      : 'bg-campos-navy text-white'

  /*
   * Abrir o modal e posicionar o cursor
   * no campo de nome.
   */

  useEffect(() => {

    const dialog =
      dialogRef.current

    if (dialog && !dialog.open) {

      dialog.showModal()

      nameInputRef.current?.focus()

    }

    return () => {

      if (dialog?.open) {

        dialog.close()

      }

    }

  }, [])

  /*
   * Formatar o valor monetário.
   */

  function formatarValor() {

    if (!defaultAmount.trim()) {

      setDefaultAmount('')

      return

    }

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

  /*
   * Salvar funcionário.
   */

  async function handleSubmit(

    event: FormEvent<HTMLFormElement>

  ) {

    event.preventDefault()

    if (saving) return

    setSaving(true)

    setError('')

    try {

      /*
       * Somente o nome é obrigatório.
       */

      if (!name.trim()) {

        throw new Error(
          'Informe o nome completo.'
        )

      }

      /*
       * Valor em branco permanece nulo.
       * Não é convertido para zero.
       */

      const amount =

        defaultAmount.trim() === ''

          ? null

          : parseAmountInput(defaultAmount)

      await onSave({

        name: name.trim(),

        receives_vt: receivesVt,

        default_amount: amount,

        active,

        needs_default_review: false

      }).catch(() => {
        notify({
          error: true,
          message: employee ? 'Falha ao atualizar cadastro' : 'Falha ao realizar cadastro'
        })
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

    <dialog

      ref={dialogRef}

      aria-labelledby="employee-dialog-title"

      onCancel={event => {

        event.preventDefault()

        if (!saving) {

          onCancel()

        }

      }}

      className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl border-0 bg-white p-0 text-campos-navy shadow-2xl backdrop:bg-slate-900/45"

    >

      {feedback}
      <div className="p-5 sm:p-6">

        {/* Cabeçalho do modal */}

        <div className="mb-5 flex items-start justify-between gap-3">

          <div>

            <h2

              id="employee-dialog-title"

              className="text-xl font-bold text-campos-navy"

            >

              {employee

                ? 'Editar funcionário'

                : 'Novo funcionário'

              }

            </h2>

            <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">

              <Building2 size={16} />

              Empresa: {COMPANY_NAMES[companyId]}

            </div>

          </div>

          <button

            type="button"

            onClick={onCancel}

            disabled={saving}

            aria-label="Fechar formulário"

            className="flex size-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50"

          >

            <X size={22} />

          </button>

        </div>

        <div className="mb-5 border-t border-slate-200" />

        {/* Formulário */}

        <form onSubmit={handleSubmit}>

          <fieldset

            disabled={saving}

            className="space-y-5"

          >

            {/* Nome completo */}

            <div>

              <label

                htmlFor="employee-name"

                className="mb-1.5 block text-sm font-medium text-campos-navy"

              >

                Nome completo

                <span className="ml-1 text-red-600">

                  *

                </span>

              </label>

              <input

                ref={nameInputRef}

                id="employee-name"

                type="text"

                value={name}

                onChange={event =>

                  setName(event.target.value)

                }

                placeholder="Digite o nome completo"

                required

                autoComplete="off"

                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none transition focus:border-campos-navy focus:ring-1 focus:ring-campos-navy"

              />

            </div>

            {/* Valor padrão mensal */}

            <div>

              <label

                htmlFor="employee-amount"

                className="mb-1.5 block text-sm font-medium text-campos-navy"

              >

                Valor do vale transporte mensal

                <span className="ml-1 text-xs font-normal text-slate-400">

                  (opcional)

                </span>

              </label>

              <div className="flex w-full max-w-[180px] items-center rounded-xl border border-slate-300 bg-white focus-within:border-campos-navy focus-within:ring-1 focus-within:ring-campos-navy">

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

                  className="min-w-0 flex-1 bg-transparent px-3 py-3 text-right text-sm outline-none"

                />

              </div>

            </div>

            {/* Recebe vale-transporte */}

            <label className="flex cursor-pointer items-center gap-3 text-sm">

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

            {/* Ativo na empresa */}

            <label className="flex cursor-pointer items-center gap-3 text-sm">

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

          </fieldset>

          {/* Mensagem de erro */}

          {error && (

            <div

              role="alert"

              className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"

            >

              {error}

            </div>

          )}

          {/* Botões */}

          <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-5">

            <button

              type="button"

              onClick={onCancel}

              disabled={saving}

              className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-campos-navy transition hover:bg-slate-50 disabled:opacity-50"

            >

              Cancelar

            </button>

            <button

              type="submit"

              disabled={saving}

              className={`rounded-full px-6 py-2.5 text-sm font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${primaryClass}`}

            >

              {saving

                ? 'Salvando...'

                : employee

                  ? 'Salvar alterações'

                  : 'Cadastrar funcionário'

              }

            </button>

          </div>

        </form>

      </div>

    </dialog>

  )

}

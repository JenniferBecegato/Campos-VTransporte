import {
  useEffect,
  useRef,
  useState,
  type FormEvent
} from 'react'

import { X } from 'lucide-react'

import type { Competency } from '../types/competency'

import {
  MONTHS,
  competencyLabel
} from '../utils/competency'

interface Props {
  competencies: Competency[]

  onCreate: (
    month: number,
    year: number,
    sourceId: string | null
  ) => Promise<void>

  onClose: () => void
}

export default function NewCompetencyModal({
  competencies,
  onCreate,
  onClose
}: Props) {

  const dialogRef = useRef<HTMLDialogElement>(null)

  const latest = competencies[0]
  const today = new Date()

  const initialMonth = latest
    ? latest.month === 12
      ? 1
      : latest.month + 1
    : today.getMonth() + 1

  const initialYear = latest
    ? latest.month === 12
      ? latest.year + 1
      : latest.year
    : today.getFullYear()

  const [month, setMonth] = useState(initialMonth)

  const [year, setYear] = useState(
    String(initialYear)
  )

  const [mode, setMode] = useState<
    'registry' | 'duplicate'
  >('registry')

  const [sourceId, setSourceId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {

    const dialog = dialogRef.current

    dialog?.showModal()

    return () => {
      dialog?.close()
    }

  }, [])

  const numericYear = Number(year)

  const previousCompetencies = competencies.filter(
    competency =>
      competency.year < numericYear ||
      (
        competency.year === numericYear &&
        competency.month < month
      )
  )

  const selectedSource = previousCompetencies.some(
    competency => competency.id === sourceId
  )
    ? sourceId
    : previousCompetencies[0]?.id ?? ''

  const alreadyExists = competencies.some(
    competency =>
      competency.year === numericYear &&
      competency.month === month
  )

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault()

    setSaving(true)
    setError('')

    try {

      if (
        !Number.isInteger(numericYear) ||
        numericYear < 1900 ||
        numericYear > 9999
      ) {
        throw new Error('Informe um ano válido.')
      }

      if (alreadyExists) {
        throw new Error('Essa competência já existe.')
      }

      if (mode === 'duplicate' && !selectedSource) {
        throw new Error(
          'Selecione uma competência anterior.'
        )
      }

      await onCreate(
        month,
        numericYear,
        mode === 'duplicate'
          ? selectedSource
          : null
      )

      onClose()

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'Erro ao criar competência.'
      )

    } finally {

      setSaving(false)

    }

  }

  return (

    <dialog
      ref={dialogRef}
      onCancel={event => {

        event.preventDefault()

        if (!saving) {
          onClose()
        }

      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl backdrop:bg-black/40"
    >

      <div className="mb-5 flex items-center justify-between">

        <h2 className="text-lg font-bold text-campos-navy">
          Nova competência
        </h2>

        <button
          type="button"
          aria-label="Fechar"
          onClick={onClose}
          disabled={saving}
          className="text-slate-500"
        >
          <X size={20} />
        </button>

      </div>

      <form onSubmit={handleSubmit}>

        <div className="grid grid-cols-2 gap-3">

          <div>

            <label
              htmlFor="new-month"
              className="mb-1 block text-xs text-slate-500"
            >
              Mês
            </label>

            <select
              id="new-month"
              value={month}
              onChange={event =>
                setMonth(Number(event.target.value))
              }
              disabled={saving}
              className="w-full rounded-lg border border-slate-300 bg-campos-light p-2.5 text-sm"
            >

              {MONTHS.map((name, index) => (

                <option
                  key={name}
                  value={index + 1}
                >
                  {name}
                </option>

              ))}

            </select>

          </div>

          <div>

            <label
              htmlFor="new-year"
              className="mb-1 block text-xs text-slate-500"
            >
              Ano
            </label>

            <input
              id="new-year"
              type="number"
              min="1900"
              max="9999"
              value={year}
              onChange={event =>
                setYear(event.target.value)
              }
              required
              disabled={saving}
              className="min-w-0 w-full rounded-lg border border-slate-300 bg-campos-light p-2.5 text-sm"
            />

          </div>

        </div>

        <p className="mb-2 mt-5 text-xs font-medium text-slate-500">
          Como montar a lista
        </p>

        <div className="space-y-2">

          <label className={`flex gap-3 rounded-xl border p-3 ${
            mode === 'registry'
              ? 'border-campos-navy bg-campos-light'
              : 'border-slate-200'
          }`}>

            <input
              type="radio"
              name="creation-mode"
              checked={mode === 'registry'}
              onChange={() => setMode('registry')}
              disabled={saving}
              className="mt-1 accent-campos-navy"
            />

            <div>

              <p className="text-sm font-semibold">
                Gerar do cadastro
              </p>

              <p className="mt-1 text-sm leading-5 text-slate-500">
                Entram os funcionários ativos que recebem VT,
                com seus valores padrão e sem situação.
              </p>

            </div>

          </label>

          <label className={`flex gap-3 rounded-xl border p-3 ${
            mode === 'duplicate'
              ? 'border-campos-navy bg-campos-light'
              : 'border-slate-200'
          }`}>

            <input
              type="radio"
              name="creation-mode"
              checked={mode === 'duplicate'}
              onChange={() => setMode('duplicate')}
              disabled={saving}
              className="mt-1 accent-campos-navy"
            />

            <div>

              <p className="text-sm font-semibold">
                Duplicar um mês anterior
              </p>

              <p className="mt-1 text-sm leading-5 text-slate-500">
                Copia valores e situações. Funcionários removidos
                daquele mês não são copiados.
              </p>

            </div>

          </label>

        </div>

        {mode === 'duplicate' && (

          <div className="mt-3">

            <label
              htmlFor="source-month"
              className="mb-1 block text-xs text-slate-500"
            >
              Competência de origem
            </label>

            <select
              id="source-month"
              value={selectedSource}
              onChange={event =>
                setSourceId(event.target.value)
              }
              disabled={
                saving ||
                previousCompetencies.length === 0
              }
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            >

              {previousCompetencies.length === 0 && (

                <option value="">
                  Nenhum mês anterior disponível
                </option>

              )}

              {previousCompetencies.map(competency => (

                <option
                  key={competency.id}
                  value={competency.id}
                >
                  {competencyLabel(competency)}
                </option>

              ))}

            </select>

          </div>

        )}

        {(error || alreadyExists) && (

          <div
            role="alert"
            className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error || 'Essa competência já existe.'}
          </div>

        )}

        <div className="mt-5 grid grid-cols-2 gap-2">

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-full border border-slate-300 px-4 py-3 text-sm font-medium"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              alreadyExists ||
              (
                mode === 'duplicate' &&
                !selectedSource
              )
            }
            className="rounded-full bg-campos-navy px-4 py-3 text-sm font-semibold text-white"
          >
            {saving ? 'Criando...' : 'Criar competência'}
          </button>

        </div>

      </form>

    </dialog>

  )
}
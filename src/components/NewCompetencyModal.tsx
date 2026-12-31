import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { Link } from 'react-router'

import type { FormEvent } from 'react'
import type { Competency } from '../types/competency'

import { competencyLabel } from '../utils/competency'

interface NewCompetencyModalProps {
  companyName: string
  competencies: Competency[]
  onCreate: (
    month: number,
    year: number,
    sourceId: string | null
  ) => Promise<void>
  onClose: () => void
}

type CreationMode = 'registration' | 'duplicate'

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

export default function NewCompetencyModal({
  companyName,
  competencies,
  onCreate,
  onClose
}: NewCompetencyModalProps) {

  const latest = competencies[0]
  const today = new Date()

  const [month, setMonth] = useState(
    latest
      ? latest.month % 12 + 1
      : today.getMonth() + 1
  )

  const [year, setYear] = useState(
    latest
      ? latest.year + (latest.month === 12 ? 1 : 0)
      : today.getFullYear()
  )

  const [mode, setMode] =
    useState<CreationMode>('registration')

  const [sourceId, setSourceId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const yearValid =
    Number.isInteger(year) &&
    year >= 1900 &&
    year <= 9999

  const existing = competencies.find(
    competency =>
      competency.month === month &&
      competency.year === year
  )

  const eligibleSources = competencies
    .filter(competency =>
      competency.year < year ||
      (
        competency.year === year &&
        competency.month < month
      )
    )
    .sort(
      (a, b) =>
        b.year - a.year ||
        b.month - a.month
    )

  const effectiveSourceId =
    eligibleSources.find(
      competency => competency.id === sourceId
    )?.id ??
    eligibleSources[0]?.id ??
    ''

  useEffect(() => {

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) {
        onClose()
      }
    }

    window.addEventListener(
      'keydown',
      handleKeyDown
    )

    return () =>
      window.removeEventListener(
        'keydown',
        handleKeyDown
      )

  }, [busy, onClose])

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault()

    if (busy) return

    setError('')

    if (!yearValid) {
      setError('Informe um ano válido.')
      return
    }

    if (existing) {
      setError(
        'Esta competência já existe para esta empresa.'
      )
      return
    }

    if (
      mode === 'duplicate' &&
      !effectiveSourceId
    ) {
      setError(
        'Selecione uma competência anterior.'
      )
      return
    }

    setBusy(true)

    try {

      await onCreate(
        month,
        year,
        mode === 'duplicate'
          ? effectiveSourceId
          : null
      )

      onClose()

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : 'Não foi possível criar a competência.'
      )

    } finally {

      setBusy(false)

    }

  }

  return (

    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4">

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-competency-title"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 text-[#1c3749] shadow-xl sm:p-6"
      >

        <div className="mb-5 flex items-start justify-between gap-3">

          <div>

            <h2
              id="new-competency-title"
              className="text-xl font-bold"
            >
              Nova competência
            </h2>

            <p className="mt-1 text-sm font-semibold text-slate-600">
              Empresa: {companyName}
            </p>

          </div>

          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            disabled={busy}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={20} />
          </button>

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          {/* Mês e ano */}

          <div className="grid grid-cols-2 gap-3">

            <label className="min-w-0 text-sm font-medium">

              Mês

              <select
                value={month}
                onChange={event => {
                  setMonth(
                    Number(event.target.value)
                  )
                  setError('')
                }}
                disabled={busy}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              >

                {MONTHS.map((label, index) => (
                  <option
                    key={label}
                    value={index + 1}
                  >
                    {label}
                  </option>
                ))}

              </select>

            </label>

            <label className="min-w-0 text-sm font-medium">

              Ano

              <input
                type="number"
                min={1900}
                max={9999}
                step={1}
                required
                value={year || ''}
                onChange={event => {
                  setYear(
                    Number(event.target.value)
                  )
                  setError('')
                }}
                disabled={busy}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              />

            </label>

          </div>

          {/* Forma de criação */}

          <fieldset
            className="space-y-2"
            disabled={busy}
          >

            <legend className="mb-2 text-sm font-semibold">
              Como deseja criar o mês?
            </legend>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-300 p-3">

              <input
                type="radio"
                name="creation-mode"
                checked={mode === 'registration'}
                onChange={() => {
                  setMode('registration')
                  setError('')
                }}
                className="mt-1 accent-[#1c3749]"
              />

              <span>

                <span className="block text-sm font-semibold">
                  Gerar a partir do cadastro
                </span>

                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  Escolha quem incluir na lista desta empresa. Os valores vêm do cadastro.
                </span>

              </span>

            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-300 p-3">

              <input
                type="radio"
                name="creation-mode"
                checked={mode === 'duplicate'}
                onChange={() => {
                  setMode('duplicate')
                  setError('')
                }}
                className="mt-1 accent-[#1c3749]"
              />

              <span>

                <span className="block text-sm font-semibold">
                  Duplicar um mês anterior
                </span>

                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  Mostra os funcionários do mês escolhido com seus valores e situações. Adicione um por vez ou todos juntos.
                </span>

              </span>

            </label>

          </fieldset>

          {/* Competência de origem */}

          {mode === 'duplicate' && (

            <label className="block text-sm font-medium">

              Competência de origem

              <select
                value={effectiveSourceId}
                onChange={event => {
                  setSourceId(event.target.value)
                  setError('')
                }}
                disabled={
                  busy ||
                  eligibleSources.length === 0
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              >

                {eligibleSources.length === 0 && (
                  <option value="">
                    Nenhum mês anterior disponível
                  </option>
                )}

                {eligibleSources.map(competency => (
                  <option
                    key={competency.id}
                    value={competency.id}
                  >
                    {competencyLabel(competency)}
                  </option>
                ))}

              </select>

            </label>

          )}

          {/* Avisos */}

          {existing && (

            <p
              role="alert"
              className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900"
            >
              {competencyLabel(existing)} já existe para {companyName}.
              <Link
                to={`/competencia?empresa=${existing.company_id}&id=${existing.id}&ano=${existing.year}`}
                onClick={onClose}
                className="mt-2 block w-fit font-semibold underline underline-offset-2"
              >
                Abrir competência
              </Link>
            </p>

          )}

          {error && (

            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>

          )}

          {/* Botões */}

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">

            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-full border border-slate-300 px-4 py-2.5 text-sm font-medium disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={
                busy ||
                !yearValid ||
                Boolean(existing) ||
                (
                  mode === 'duplicate' &&
                  !effectiveSourceId
                )
              }
              className="rounded-full bg-[#1c3749] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#294c64] disabled:cursor-not-allowed disabled:opacity-50"
            >

              {busy
                ? 'Criando...'
                : 'Criar competência'}

            </button>

          </div>

        </form>

      </section>

    </div>

  )

}

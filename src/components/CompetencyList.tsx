import { useRef, useState } from 'react'
import { Download, List, X } from 'lucide-react'
import { exportCompetencyExcel } from '../services/excelService'
import { COMPANY_NAMES } from '../types/company'
import type { Competency, MonthlyEntry } from '../types/competency'
import type { Employee } from '../types/employee'
import { calculateTotal, competencyLabel } from '../utils/competency'
import { formatBRL } from '../utils/money'

interface Props {
  competency: Competency
  entries: MonthlyEntry[]
  employees: Map<string, Employee>
  busy: boolean
  onRemove: (entry: MonthlyEntry) => Promise<void>
}

export default function CompetencyList({ competency, entries, employees, busy, onRemove }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [removing, setRemoving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const total = formatBRL(calculateTotal(entries))
  const disabled = busy || removing || exporting

  async function remove(entry: MonthlyEntry) {
    setRemoving(true)
    setError('')
    try {
      await onRemove(entry)
    } catch {
      setError('Falha ao tirar a pessoa da lista. Tente novamente.')
    } finally {
      setRemoving(false)
    }
  }

  async function save() {
    setExporting(true)
    setError('')
    try {
      await exportCompetencyExcel(competency, competency.company_id)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao gerar o Excel.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="mt-4 text-sm text-campos-navy">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto font-semibold">{entries.length} na lista · {total}</span>
        <button type="button" disabled={disabled} onClick={() => {
          setError('')
          dialog.current?.showModal()
        }} className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 font-semibold disabled:opacity-50">
          <List size={16} /> Ver lista
        </button>
        <button type="button" disabled={disabled || !entries.length} onClick={save}
          className="flex items-center gap-2 rounded-full bg-campos-navy px-4 py-2.5 font-semibold text-white disabled:opacity-50">
          <Download size={16} /> {exporting ? 'Gerando...' : 'Salvar Excel'}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      <dialog ref={dialog} aria-labelledby="list-title"
        className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-lg rounded-2xl bg-white p-5 text-campos-navy shadow-xl backdrop:bg-slate-950/45 backdrop:backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <h2 id="list-title" className="text-lg font-bold">Lista de funcionários ({entries.length})</h2>
          <button type="button" aria-label="Fechar lista" onClick={() => dialog.current?.close()} className="rounded-full p-2 hover:bg-slate-100"><X size={18} /></button>
        </div>
        <p className="mb-3 text-slate-500">{COMPANY_NAMES[competency.company_id]} · {competencyLabel(competency)}</p>
        <ul className="max-h-[45dvh] divide-y divide-slate-200 overflow-y-auto border-y border-slate-200">
          {!entries.length && <li className="py-5 text-center">A lista está vazia.</li>}
          {entries.map(entry => {
            const name = employees.get(entry.employee_id)?.name ?? 'Cadastro não localizado'
            return (
              <li key={entry.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 break-words">{name}
                  <span className="block text-xs text-slate-500">{entry.status || 'Normal'}</span>
                </span>
                <strong>{entry.amount === null ? 'Sem valor' : formatBRL(entry.amount)}</strong>
                <button type="button" disabled={disabled} aria-label={`Tirar ${name} da lista`}
                  onClick={() => remove(entry)} className="rounded-full p-2 text-red-600 hover:bg-red-50 disabled:opacity-50">
                  <X size={16} />
                </button>
              </li>
            )
          })}
        </ul>
        {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
        <div className="mt-4 flex items-center justify-between">
          <strong>Total {total}</strong>
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-full bg-campos-navy px-5 py-2 text-white">Voltar</button>
        </div>
      </dialog>
    </div>
  )
}

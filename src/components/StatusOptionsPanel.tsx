import { useState } from 'react'
import { X } from 'lucide-react'
import type { StatusOption } from '../types/competency'

interface Props {
  options: StatusOption[]
  onAdd: (label: string) => Promise<void>
  onRemove: (option: StatusOption) => Promise<void>
  onClose: () => void
}

export default function StatusOptionsPanel({ options, onAdd, onRemove, onClose }: Props) {
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const named = options.filter(option => option.label.trim())
  async function save(remove?: StatusOption) {
    setBusy(true)
    setError('')
    try {
      if (remove) await onRemove(remove)
      else {
        await onAdd(label.trim())
        setLabel('')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o status.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mb-3 ml-auto w-full max-w-md space-y-2 rounded-xl border border-slate-300 bg-white p-3 text-sm">
      <div className="flex justify-between text-campos-navy">
        <h2 className="font-bold">Opções de status</h2>
        <button onClick={onClose}>Fechar</button>
      </div>
      <form className="flex gap-2" onSubmit={event => {
        event.preventDefault()
        if (label.trim() && !busy) void save()
      }}>
        <input className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1.5"
          aria-label="Novo status" placeholder="Novo status" disabled={busy}
          value={label} onChange={event => setLabel(event.target.value)} />
        <button className="rounded-lg bg-campos-navy px-3 text-white disabled:opacity-50"
          disabled={busy || !label.trim()}>Adicionar</button>
      </form>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-slate-200 pt-2">
        {named.map(option => (
          <li key={option.id} className="flex min-w-0 items-center gap-1">
            <span className="min-w-0 break-words">{option.label}</span>
            <button type="button" title="Remover situação" aria-label={`Remover ${option.label}`}
              disabled={busy} onClick={() => void save(option)}
              className="grid size-6 shrink-0 place-items-center rounded-full text-red-600 hover:bg-red-50 disabled:opacity-50">
              <X size={15} strokeWidth={2.5} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

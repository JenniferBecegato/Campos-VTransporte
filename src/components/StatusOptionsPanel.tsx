import { useState } from 'react'
import type { StatusOption } from '../types/competency'

interface Props {
  options: StatusOption[]
  onAdd: (label: string) => Promise<void>
  onToggle: (option: StatusOption) => Promise<void>
  onClose: () => void
}

export default function StatusOptionsPanel({ options, onAdd, onToggle, onClose }: Props) {
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(option?: StatusOption) {
    setBusy(true)
    setError('')
    try {
      if (option) await onToggle(option)
      else {
        await onAdd(label.trim())
        setLabel('')
      }
    } catch {
      setError('Não foi possível salvar o status. Confira se o nome já existe e tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mb-4 space-y-3 rounded-xl border border-slate-300 bg-white p-4 text-sm">
      <div className="flex justify-between text-campos-navy">
        <h2 className="font-bold">Opções de status</h2>
        <button onClick={onClose}>Fechar</button>
      </div>
      <form className="flex gap-2" onSubmit={event => {
        event.preventDefault()
        if (label.trim() && !busy) void save()
      }}>
        <input className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2"
          aria-label="Novo status" placeholder="Novo status" disabled={busy}
          value={label} onChange={event => setLabel(event.target.value)} />
        <button className="rounded-lg bg-campos-navy px-3 text-white disabled:opacity-50"
          disabled={busy || !label.trim()}>Adicionar</button>
      </form>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {options.map(option => (
        <label key={option.id} className="flex items-center gap-2">
          <input type="checkbox" checked={option.active} disabled={busy}
            onChange={() => void save(option)} />
          {option.label}
        </label>
      ))}
    </section>
  )
}

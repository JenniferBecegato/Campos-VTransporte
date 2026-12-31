import { useState } from 'react'
import type { StatusOption } from '../types/competency'

interface Props {
  options: StatusOption[]
  onAdd: (label: string) => Promise<void>
  onToggle: (ids: string[], active: boolean) => Promise<void>
  onClose: () => void
}

export default function StatusOptionsPanel({ options, onAdd, onToggle, onClose }: Props) {
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const named = options.filter(option => option.label.trim())
  const all = named.length > 0 && named.every(option => option.active)
  const partial = !all && named.some(option => option.active)

  async function save(ids?: string[], active = false) {
    setBusy(true)
    setError('')
    try {
      if (ids) await onToggle(ids, active)
      else {
        await onAdd(label.trim())
        setLabel('')
      }
    } catch {
      setError(ids ? 'Não foi possível atualizar as situações. Tente novamente.' : 'Não foi possível salvar o status. Confira se o nome já existe e tente novamente.')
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
      <label className="flex items-center gap-2 border-b border-slate-200 pb-2 font-semibold text-campos-navy">
        <input type="checkbox" checked={all} disabled={busy || !named.length}
          ref={input => { if (input) input.indeterminate = partial }}
          onChange={event => void save(named.map(option => option.id), event.target.checked)} />
        Selecionar todas
      </label>
      {named.map(option => (
        <label key={option.id} className="flex items-center gap-2">
          <input type="checkbox" checked={option.active} disabled={busy}
            onChange={event => void save([option.id], event.target.checked)} />
          {option.label}
        </label>
      ))}
    </section>
  )
}

import { useState } from 'react'
import type { StatusOption } from '../types/competency'

interface Props {
  name: string
  value: string
  options: StatusOption[]
  disabled: boolean
  onCommit: (status: string) => void
  onDraft?: (status: string) => void
}

export default function StatusField({ name, value, options, disabled, onCommit, onDraft }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const labels = options.filter(option => option.active && option.label.trim())
    .map(option => option.label)
    .filter(label => !['licença', 'outra'].includes(label.trim().toLocaleLowerCase('pt-BR')))
  labels.push('Licença')
  const inactive = value && !labels.includes(value) && value !== 'Outra' &&
    options.some(option => !option.active && option.label === value)
  const custom = draft !== null || (value !== '' && !inactive && !labels.includes(value))
  const field = 'w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm'

  return (
    <>
      <select
        aria-label={`Situação de ${name}`}
        className={`${field} text-center`}
        value={custom ? 'Outra' : value}
        disabled={disabled}
        onChange={event => {
          const next = event.target.value
          if (next === 'Outra') {
            setDraft('')
            onDraft?.('Outra')
          } else {
            setDraft(null)
            onCommit(next)
          }
        }}
      >
        <option value="">— normal —</option>
        {inactive && <option value={value}>{value} (inativa)</option>}
        {labels.map(label => <option key={label}>{label}</option>)}
        <option value="Outra">Outra</option>
      </select>
      {custom && (
        <input
          autoFocus={draft === ''}
          aria-label={`Outra situação de ${name}`}
          placeholder="Digite a situação"
          className={`${field} mt-1.5`}
          disabled={disabled}
          value={draft ?? (value === 'Outra' ? '' : value)}
          onChange={event => {
            const text = event.target.value
            setDraft(text)
            onDraft?.(text.trim() || 'Outra')
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              event.currentTarget.blur()
            }
          }}
          onBlur={event => {
            const text = event.target.value.trim() || 'Outra'
            setDraft(null)
            if (text !== value) onCommit(text)
          }}
        />
      )}
    </>
  )
}

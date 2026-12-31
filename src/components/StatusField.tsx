import type { StatusOption } from '../types/competency'

interface Props {
  name: string
  value: string
  options: StatusOption[]
  disabled: boolean
  onCommit: (status: string) => void
}

export default function StatusField({ name, value, options, disabled, onCommit }: Props) {
  const named = options.filter(option => option.label.trim())
  return (
    <select
      aria-label={`Situação de ${name}`}
      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-center text-sm"
      value={value}
      disabled={disabled}
      onChange={event => onCommit(event.target.value)}
    >
      <option value="">— normal —</option>
      {value && !named.some(option => option.label === value) && (
        <option disabled value={value}>{value}</option>
      )}
      {named.map(option => <option key={option.id} value={option.label}>{option.label}</option>)}
    </select>
  )
}

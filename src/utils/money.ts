const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
})

export function formatBRL(amount: number) {
  return currency.format(amount)
}

export function formatAmountInput(amount: number | null) {
  if (amount === null) return ''
  return amount.toFixed(2).replace('.', ',')
}

export function parseAmountInput(input: string) {
  if (!input.trim()) return null
  const value = input.trim().replace(/^R\$\s*/i, '')
  const normalized = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(value)
    ? value.replaceAll('.', '')
    : value

  const amount = Number(normalized.replace(',', '.'))
  if (!/^\d+([.,]\d{1,2})?$/.test(normalized) || !Number.isFinite(amount)) {
    throw new Error('Informe um valor válido, como 150,00.')
  }
  return amount
}

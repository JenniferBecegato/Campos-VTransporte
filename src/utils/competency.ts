import type {
  Competency,
  MonthlyEntry
} from '../types/competency'

export const MONTHS = [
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

export function competencyLabel(
  competency: Pick<Competency, 'month' | 'year'>
): string {

  return `${MONTHS[competency.month - 1]} de ${competency.year}`

}

export function calculateTotal(
  entries: MonthlyEntry[]
): number {

  const totalCents = entries
    .filter(entry => !entry.removed)
    .reduce((total, entry) => {

      if (entry.amount === null) {
        return total
      }

      return total + Math.round(entry.amount * 100)

    }, 0)

  return totalCents / 100

}

export function hasAmountDifference(
  amount: number | null,
  defaultAmount: number | null
): boolean {

  if (amount === null || defaultAmount === null) {
    return false
  }

  if (defaultAmount === 0) {
    return amount !== 0
  }

  const difference =
    Math.abs(amount - defaultAmount) / defaultAmount

  return difference >= 0.30

}
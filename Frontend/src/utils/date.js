// formatDate('2026-03-09T00:00:00Z') -> "9 March 2026"
export const formatDate = (value) => {
  const date = new Date(value)
  if (value == null || Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric' })
}

// Orders are delivered four days after they are placed.
export const deliveryDate = (from = Date.now()) =>
  formatDate(new Date(from).getTime() + 4 * 24 * 60 * 60 * 1000)

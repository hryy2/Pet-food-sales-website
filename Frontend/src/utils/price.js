// Prices are in New Zealand dollars. Mirrors Backend/utils/pricing.js so the
// amounts shown match what the backend charges.

export const roundMoney = (value) => Math.round(((Number(value) || 0) + Number.EPSILON) * 100) / 100

// Unit price after the product's percentage discount, rounded to cents.
export const discountedUnitPrice = (product) => {
  const price = Number(product?.price) || 0
  const discount = Math.min(Math.max(Number(product?.discount) || 0, 0), 100)
  return roundMoney(price * (1 - discount / 100))
}

// formatPrice(12) -> "NZ$12.00"
export const formatPrice = (value) => `NZ$${roundMoney(value).toFixed(2)}`

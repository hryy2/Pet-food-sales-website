import { formatPrice, discountedUnitPrice, roundMoney } from '../src/utils/price'

describe('price utils', () => {
  it('formats amounts as NZ$ with two decimals', () => {
    expect(formatPrice(12)).toBe('NZ$12.00')
    expect(formatPrice(9.5)).toBe('NZ$9.50')
    expect(formatPrice(1.005)).toBe('NZ$1.01')
    expect(formatPrice(0)).toBe('NZ$0.00')
    expect(formatPrice(undefined)).toBe('NZ$0.00')
  })

  it('rounds the discounted unit price to cents like the backend', () => {
    expect(discountedUnitPrice({ price: 99.99, discount: 15 })).toBe(84.99)
    expect(discountedUnitPrice({ price: 100, discount: 0 })).toBe(100)
    expect(discountedUnitPrice({ price: 100, discount: 150 })).toBe(0)
    expect(roundMoney(0.1 + 0.2)).toBe(0.3)
  })
})

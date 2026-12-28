import { lineOptions, linePrice, orderStatusLabel, orderTotal } from '../src/utils/order'
import { formatDate } from '../src/utils/date'

describe('order helpers', () => {
  it('uses the price paid, not the current price', () => {
    const line = { price: 9, count: 2, product: { price: 50, discount: 0 } }
    expect(linePrice(line)).toBe(18)
    expect(orderTotal({ products: [line] })).toBe(18)
  })

  it('leaves out options a product does not have', () => {
    expect(lineOptions({ size: '1kg', count: 1 })).toBe('Size: 1kg · Quantity: 1')
  })

  it('gives a new order a readable status', () => {
    expect(orderStatusLabel('Cash On Delivery')).toBe('Order placed')
    expect(orderStatusLabel('Delivered')).toBe('Delivered')
  })

  it('formats dates and tolerates missing ones', () => {
    expect(formatDate(new Date(2026, 2, 9))).toBe('9 March 2026')
    expect(formatDate(null)).toBe('')
  })
})

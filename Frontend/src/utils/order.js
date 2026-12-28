import { discountedUnitPrice, roundMoney } from './price'

// 下单时的成交单价存在订单行里；老订单没有这个字段时才按商品当前价格算
export const linePrice = (line) =>
  roundMoney((typeof line.price === 'number' ? line.price : discountedUnitPrice(line.product)) * line.count)

export const orderTotal = (order) =>
  typeof order.paymentIntent?.amount === 'number'
    ? order.paymentIntent.amount
    : roundMoney(order.products.reduce((sum, line) => sum + linePrice(line), 0))

// A short, readable number made from the end of the order's id.
export const orderNumber = (order) => `#${String(order._id).slice(-8).toUpperCase()}`

// The API stores a new order's status as its payment method.
export const orderStatusLabel = (status) =>
  ({ 'Cash On Delivery': 'Order placed', 'Not Processed': 'Order placed', Dispatch: 'Dispatched' })[status] || status

export const lineOptions = (line) =>
  [
    line.size && `Size: ${line.size}`,
    line.color && `Colour: ${line.color.split('-')[0]}`,
    `Quantity: ${line.count}`,
  ]
    .filter(Boolean)
    .join(' · ')

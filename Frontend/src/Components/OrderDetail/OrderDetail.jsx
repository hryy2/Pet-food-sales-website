import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import ClipLoader from 'react-spinners/ClipLoader'
import Button from '../Button/Button'
import { getOrder } from '../../services/Order/OrderAction'
import { formatAddress } from '../../utils/address'
import { formatPrice } from '../../utils/price'
import { deliveryDate, formatDate } from '../../utils/date'
import { lineOptions, linePrice, orderNumber, orderStatusLabel, orderTotal } from '../../utils/order'
import './OrderDetail.css'

const ORDERS_PATH = '/userprofile?tab=My Orders'

function OrderDetail() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const [fetched, setFetched] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    Promise.resolve(dispatch(getOrder())).then((error) => {
      setFailed(Boolean(error))
      setFetched(true)
    })
  }, [dispatch])
  const { Order } = useSelector((state) => state.order)

  // Older links end in `-${line id}`; only the order id is needed.
  const [orderId] = (id || '').split('-')
  const order = Array.isArray(Order) ? Order.find((item) => item._id === orderId) : undefined

  if (!order) {
    return (
      <div className='orderDetailMessage'>
        {fetched ? (
          <>
            <p>
              {failed
                ? 'We couldn\u2019t load this order. Please refresh the page.'
                : 'We couldn\u2019t find this order.'}
            </p>
            <Button widthButton='200px' navigation={ORDERS_PATH} title='View my orders' />
          </>
        ) : (
          <ClipLoader color='#52ab98' size={35} aria-label='Loading your order' />
        )}
      </div>
    )
  }

  const address = order.products[0]?.address || {}
  const total = formatPrice(orderTotal(order))

  return (
    <div className='orderDetail'>
      <Link to={ORDERS_PATH} className='orderDetailBack'>
        &larr; My Orders
      </Link>
      <header className='orderDetailHeader'>
        <h1>Order {orderNumber(order)}</h1>
        <p>
          Placed on {formatDate(order.createdAt)} &middot; {orderStatusLabel(order.orderStatus)}
        </p>
      </header>
      <div className='orderDetailCards'>
        <section className='orderDetailCard'>
          <h2>Delivery address</h2>
          <p className='orderDetailName'>{address.name}</p>
          <p>{formatAddress(address)}</p>
          <p>{address.mobile}</p>
        </section>
        <section className='orderDetailCard'>
          <h2>Payment and delivery</h2>
          <p>Cash on delivery</p>
          {order.orderStatus !== 'Cancelled' && <p>Delivery by {deliveryDate(order.createdAt)}</p>}
        </section>
      </div>
      <section className='orderDetailCard'>
        <h2>Items</h2>
        {order.products.map((line) => (
          <div key={line._id} className='orderDetailLine'>
            {line.product && <img src={line.product.images?.[0]?.url} alt='' />}
            <div className='orderDetailLineInfo'>
              {line.product ? (
                <Link to={`/productdetail/${line.product._id}`} className='orderDetailName'>
                  {line.product.title}
                </Link>
              ) : (
                <p className='orderDetailName'>This product is no longer available</p>
              )}
              <p>{lineOptions(line)}</p>
            </div>
            <p className='orderDetailName orderDetailLinePrice'>{formatPrice(linePrice(line))}</p>
          </div>
        ))}
        <p className='orderDetailRow'>
          <span>Delivery</span>
          <span>Free</span>
        </p>
        <p className='orderDetailRow orderDetailTotal'>
          <span>Total</span>
          <span>{total}</span>
        </p>
      </section>
    </div>
  )
}

export default OrderDetail

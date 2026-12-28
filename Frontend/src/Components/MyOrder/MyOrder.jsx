import React, { useEffect, useState } from 'react'
import './MyOrder.css'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import ReactStars from 'react-rating-stars-component'
import { toast } from 'react-toastify'
import ClipLoader from 'react-spinners/ClipLoader'
import Button from '../Button/Button'
import { getOrder } from '../../services/Order/OrderAction'
import { userDetail } from '../../services/Authentication/authAction'
import { postRating } from '../../services/Rating/RatingAction'
import { formatPrice } from '../../utils/price'
import { formatDate } from '../../utils/date'
import { lineOptions, linePrice, orderNumber, orderStatusLabel, orderTotal } from '../../utils/order'

function MyOrder() {
  const dispatch = useDispatch()
  const [fetched, setFetched] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.resolve(dispatch(getOrder())).then((error) => {
      setFailed(Boolean(error))
      setFetched(true)
    })
    dispatch(userDetail())
  }, [dispatch])

  const { userInformation } = useSelector((state) => state.auth)
  const { Order } = useSelector((state) => state.order)
  const orders = Array.isArray(Order) ? Order : []

  // 后端只接受 1-5 的整数星级
  const rateProduct = async (prodId, star) => {
    const error = await dispatch(postRating({ prodId, star }))
    if (error) {
      toast.error(error.message || 'Could not save your rating')
      return
    }
    toast.success('Thank you for your feedback')
    await dispatch(getOrder())
  }

  if (orders.length === 0) {
    return (
      <div className='myOrders'>
        <h2 className='myOrdersHeading'>My Orders</h2>
        <div className='myOrdersMessage'>
          {fetched ? (
            <>
              <p>
                {failed
                  ? 'We couldn\u2019t load your orders. Please refresh the page.'
                  : 'You haven\u2019t placed any orders yet.'}
              </p>
              <Button widthButton='200px' navigation='/store' title='Shop Now' />
            </>
          ) : (
            <ClipLoader color='#52ab98' size={35} aria-label='Loading your orders' />
          )}
        </div>
      </div>
    )
  }

  return (
    <div className='myOrders'>
      <h2 className='myOrdersHeading'>My Orders</h2>
      {orders.map((order) => (
        <article key={order._id} className='orderCard'>
          <header className='orderCardHeader'>
            <div>
              <p className='orderCardNumber'>Order {orderNumber(order)}</p>
              <p className='orderCardDate'>Placed on {formatDate(order.createdAt)}</p>
            </div>
            <span className={order.orderStatus === 'Cancelled' ? 'orderStatus cancelled' : 'orderStatus'}>
              {orderStatusLabel(order.orderStatus)}
            </span>
          </header>
          {order.products.map((line) => {
            const product = line.product
            const myRating = product?.ratings?.find((rating) => rating.postedBy === userInformation?._id)
            return (
              <div key={line._id} className='orderLine'>
                {product && <img src={product.images?.[0]?.url} alt='' />}
                <div className='orderLineInfo'>
                  {product ? (
                    <Link to={`/productdetail/${product._id}`} className='orderLineTitle'>
                      {product.title}
                    </Link>
                  ) : (
                    <p className='orderLineTitle'>This product is no longer available</p>
                  )}
                  <p className='orderLineOptions'>{lineOptions(line)}</p>
                  {product && (
                    <div className='orderLineRating'>
                      {myRating ? 'Your rating' : 'Rate this product'}
                      <ReactStars
                        key={myRating ? 'rated' : 'unrated'}
                        edit={!myRating}
                        count={5}
                        value={myRating?.star || 0}
                        onChange={(star) => rateProduct(product._id, star)}
                        size={20}
                        activeColor='#FFA534'
                      />
                    </div>
                  )}
                </div>
                <p className='orderLinePrice'>{formatPrice(linePrice(line))}</p>
              </div>
            )
          })}
          <footer className='orderCardFooter'>
            <Link to={`/order-detail/${order._id}`}>View order details</Link>
            <p>
              Total <strong>{formatPrice(orderTotal(order))}</strong>
            </p>
          </footer>
        </article>
      ))}
    </div>
  )
}

export default MyOrder

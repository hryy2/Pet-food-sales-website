import React, { useEffect } from 'react'
import './MyOrder.css'
import { useDispatch, useSelector } from 'react-redux'
import { getOrder } from '../../services/Order/OrderAction'
import { formatPrice, discountedUnitPrice } from '../../utils/price'
import { useNavigate } from 'react-router-dom'
import ReactStars from 'react-rating-stars-component'
import { userDetail } from '../../services/Authentication/authAction'
import { postRating } from '../../services/Rating/RatingAction'
import { toast } from 'react-toastify'

// 下单时的成交单价存在订单行里；老订单没有这个字段时才按商品当前价格算
const linePrice = (line) =>
  typeof line.price === 'number' ? line.price * line.count : discountedUnitPrice(line.product) * line.count

function MyOrder() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  useEffect(() => {
    dispatch(getOrder())
    dispatch(userDetail())
  }, [dispatch])

  const user = useSelector((state) => state.auth)
  const { userInformation } = user
  const orderState = useSelector((state) => state.order)
  const { Order } = orderState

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

  return (
    <div className='myOrderBox'>
      {Order && Order.length > 0 ? (
        Order.map((item) =>
          item.products.map((product) => {
            const myRating = product.product?.ratings?.find(
              (rating) => rating.postedBy === userInformation?._id
            )
            return (
              <div key={`${item._id}-${product._id}`} className='orderBox'>
                <img
                  className='myOrderImage'
                  src={product.product?.images?.[0]?.url}
                  alt={product.product?.title || 'Product'}
                />
                <div className='orderProductDetail'>
                  <div className='productInfo'>
                    <p
                      onClick={() => navigate(`/order-detail/${item._id}-${product._id}`)}
                      className='orderProductName'
                    >
                      {product.product
                        ? `${product.product.brand} ${product.product.title}`
                        : 'This product is no longer available'}
                    </p>
                    <p className='orderProductDetails'>
                      Color: {product.color?.split('-')[0]} | Size: {product.size} | Quantity: {product.count}
                    </p>
                  </div>

                  <div className='ratingAndPrice'>
                    {product.product &&
                      (myRating ? (
                        <ReactStars
                          key='rated'
                          edit={false}
                          count={5}
                          value={myRating.star}
                          size={20}
                          activeColor='#FFA534'
                        />
                      ) : (
                        <ReactStars
                          key='unrated'
                          edit={true}
                          count={5}
                          value={0}
                          onChange={(newValue) => rateProduct(product.product._id, newValue)}
                          size={20}
                          activeColor='#FFA534'
                        />
                      ))}
                    <p className='orderPrice'>{formatPrice(linePrice(product))}</p>
                  </div>

                  <div className={`orderStatus ${item.orderStatus === 'Cancelled' ? 'cancelled' : ''}`}>
                    {item.orderStatus}
                  </div>
                </div>
              </div>
            )
          })
        )
      ) : (
        <div className='noOrdersMessage'>
          <p>You haven't placed any order yet!</p>
        </div>
      )}
    </div>
  )
}

export default MyOrder

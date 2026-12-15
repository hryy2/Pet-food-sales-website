import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { getOrder } from '../../services/Order/OrderAction'
import { formatPrice, discountedUnitPrice } from '../../utils/price'
import './OrderDetail.css'

function OrderDetail() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const [fetched, setFetched] = useState(false)
  useEffect(() => {
    Promise.resolve(dispatch(getOrder())).finally(() => setFetched(true))
  }, [dispatch])
  const { loading, Order } = useSelector((state) => state.order)

  // 路由参数是 `${订单 id}-${订单行 id}`
  const [orderId, lineId] = (id || '').split('-')
  const order = Array.isArray(Order) ? Order.find((item) => item._id === orderId) : undefined
  const product = order?.products?.find((line) => line._id === lineId)

  if (!product) {
    return (
      <div className='orderDetail'>
        {fetched && !loading && <p className='text-center'>Order not found.</p>}
      </div>
    )
  }

  // 下单时的成交单价存在订单行里；老订单没有这个字段时才按商品当前价格算
  const unitPrice = typeof product.price === 'number' ? product.price : discountedUnitPrice(product.product)
  const address = product.address || {}

  return (
    <div className='orderDetail'>
      <div className='orderDetailBox'>
        <div className='delvieryAddress'>
          <p className='deliveryAddressText'>Delivery address</p>
          <p className='deliveryAddressName'>
            {address.name}&nbsp;&nbsp;{address.mobile}
          </p>
          <p className='deliveryAddressDetail'>
            {[address.address, address.locality, address.city, address.state].filter(Boolean).join(', ')}
          </p>
          <p className='text-xs font-medium'>{address.pincode}</p>
        </div>
        <div className='orderDetailProductDetail'>
          <img className='myOrderImage' src={product.product?.images?.[0]?.url} alt={product.product?.title || 'Product'} />

          <div className='w-[35%]'>
            <p className='orderProductName '>
              {product.product
                ? `${product.product.brand} ${product.product.title}`
                : 'This product is no longer available'}
            </p>
            <p className='orderProductColor'>
              Color: {product.color?.split('-')[0]}&nbsp;&nbsp;Size: {product.size}&nbsp;&nbsp;Quantity: {product.count}
            </p>
          </div>
          <p className='flex flex-row items-center'>{formatPrice(unitPrice * product.count)}</p>
        </div>
      </div>
    </div>
  )
}

export default OrderDetail

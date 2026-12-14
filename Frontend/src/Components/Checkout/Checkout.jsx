import { useSelector, useDispatch } from 'react-redux'
import './Checkout.css'
import React, { useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import ClipLoader from 'react-spinners/ClipLoader'
import { FaIndianRupeeSign } from 'react-icons/fa6'
import { userDetail } from '../../services/Authentication/authAction'
import { getCart } from '../../services/Cart/CartAction'
import { useNavigate } from 'react-router-dom'
import { createOrder } from '../../services/Order/OrderAction'
function Checkout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth)
  const cart = useSelector((state) => state.cart)
  const orderLoading = useSelector((state) => state.order.loading)
  const { loading: userDetailLoading, userInformation } = user
  const { Cart, loading } = cart
  // The order total is computed by the server from the cart; only the
  // payment method and the chosen saved address are sent.
  const [orderDetail, setOrderDetail] = useState({
    address: '',
    COD: true,
  })
  useEffect(() => {
    dispatch(userDetail())
    dispatch(getCart())
  }, [])
  useEffect(() => {
    setOrderDetail((prevOrderDetail) => ({
      ...prevOrderDetail,
      address: userInformation?.address?.[0],
    }))
  }, [userInformation])
  const placeOrder = async () => {
    if (!orderDetail.address?._id) {
      toast.error('Please add or select a delivery address')
      return
    }
    const error = await dispatch(createOrder({ COD: orderDetail.COD, address: orderDetail.address._id }))
    if (error) {
      toast.error(error.message || 'Could not place your order')
      return
    }
    dispatch(getCart())
    navigate('/order-success')
  }
  return (
    <div className='flex '>
      {(userDetailLoading || orderLoading) && (
        <div className='loader'>
          <ClipLoader
            color={'#52ab98'}
            loading={userDetailLoading || orderLoading}
            size={25}
            aria-label='Loading Spinner'
            data-testid='loader'
          />
        </div>
      )}
      <div className='flex flex-col AddToCartPage md:flex-row w-[100%]'>
        <section className=' md:w-2/3 checkoutContainer'>
          <div className='selectAddress w-[100%]'>
            <p className='selectAddress'>Select delivery address</p>
            <div className='addresses'>
              {userInformation &&
                userInformation.address?.map((item) => (
                  <div key={item._id} className='selectaddressBox'>
                    <input
                      type='checkbox'
                      checked={orderDetail.address?._id === item._id}
                      onChange={() =>
                        setOrderDetail((prevOrderDetail) => ({ ...prevOrderDetail, address: item }))
                      }
                      className='checkBoxFilter'
                    />
                    <div>
                      <div className='flex flex-row items-center justify-between'>
                        <p className='font-medium selectaddressName'>
                          {item.name}&nbsp;&nbsp;{item.mobile}
                        </p>
                      </div>
                      <p className='selectaddressDetail'>
                        {item.address},{item.locality},{item.city},{item.state}
                      </p>
                      <p className='text-xs font-medium'>{item.pincode}</p>
                    </div>
                  </div>
                ))}
            </div>
            <p className='codOrder'>Cash on delivery</p>
          </div>
        </section>
        <section className='w-[100%] mt-4 md:mt-0 md:w-1/3 billContainer'>
          <div className='cartBillContainer md:ml-2'>
            <p className='cartDelivery'>Delivery Free</p>
            <p className='cartDeliveryDate'>
              Delivery Date:{' '}
              {new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toLocaleDateString('en-GB')}
            </p>
            <p className='mt-5'></p>
            {/* Coupon input hidden: the backend has no coupon endpoint yet. */}
            <div className=' cartPriceContainer'>
              <div className='totalContainer'>
                <p className='subTotal'>Subtotal</p>
                <p className=' subTotal'>
                  <FaIndianRupeeSign size={14} />
                  {Cart.totalPrice}
                </p>
              </div>
              <div className='totalContainer'>
                <p className='smallHeadPrice'>Delivery</p>
                <p className='smallHeadPrice'> Free</p>
              </div>
            </div>
            <div className='totalContainer'>
              <p className='subTotal'>Total Amount</p>
              <p className=' subTotal'>Rs. {Cart.totalPrice}</p>
            </div>
            <div className='proceedToCheckOut'>
              <p onClick={placeOrder} className='continueShop'>
                Place Order
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default Checkout

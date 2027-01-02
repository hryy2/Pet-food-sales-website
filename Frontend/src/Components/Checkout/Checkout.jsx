import './Checkout.css'
import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import ClipLoader from 'react-spinners/ClipLoader'
import { FaPlus } from 'react-icons/fa6'
import AddressForm from '../AddressForm/AddressForm'
import Button from '../Button/Button'
import { formatPrice, discountedUnitPrice } from '../../utils/price'
import { formatAddress } from '../../utils/address'
import { deliveryDate } from '../../utils/date'
import { userDetail } from '../../services/Authentication/authAction'
import { getCart } from '../../services/Cart/CartAction'
import { createOrder } from '../../services/Order/OrderAction'

function Checkout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { userInformation } = useSelector((state) => state.auth)
  const { Cart } = useSelector((state) => state.cart)
  const [fetched, setFetched] = useState(false)
  const [failed, setFailed] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [adding, setAdding] = useState(false)
  const [chosenId, setChosenId] = useState(null)

  useEffect(() => {
    Promise.all([dispatch(userDetail()), dispatch(getCart())]).then((errors) => {
      setFailed(errors.some(Boolean))
      setFetched(true)
    })
  }, [dispatch])

  const addresses = userInformation?.address || []
  // The newest address is first, so it is the default until one is picked.
  const selected = addresses.find((item) => item._id === chosenId) || addresses[0]
  const items = Cart?.products || []

  // The order total is computed by the server from the cart; only the
  // payment method and the chosen saved address are sent.
  const placeOrder = async () => {
    if (placing) return
    if (!selected) {
      toast.error('Please add a delivery address')
      return
    }
    setPlacing(true)
    const error = await dispatch(createOrder({ COD: true, address: selected._id }))
    if (error) {
      setPlacing(false)
      toast.error(error.message || 'Could not place your order')
      return
    }
    navigate('/order-success', { replace: true })
    dispatch(getCart())
  }

  if (!fetched) {
    return (
      <div className='checkoutMessage'>
        <ClipLoader color='#52ab98' size={35} aria-label='Loading checkout' />
      </div>
    )
  }

  if (failed) {
    return (
      <div className='checkoutMessage'>
        <p>We couldn&rsquo;t load your checkout. Please refresh the page.</p>
      </div>
    )
  }

  if (items.length === 0 && !placing) {
    return (
      <div className='checkoutMessage'>
        <img src='/images/illustrations/empty-cart.webp' alt='' width='200' height='200' />
        <p>Your cart is empty, so there is nothing to check out.</p>
        <Button widthButton='200px' navigation='/store' title='Shop Now' />
      </div>
    )
  }

  const showForm = adding || addresses.length === 0

  return (
    <div className='checkoutPage'>
      <div>
        <h1 className='checkoutHeading'>Checkout</h1>
        <section className='checkoutCard'>
          <h2>Delivery address</h2>
          {addresses.map((item) => (
            <label
              key={item._id}
              className={selected._id === item._id ? 'checkoutOption selected' : 'checkoutOption'}
            >
              <input
                type='radio'
                name='delivery-address'
                checked={selected._id === item._id}
                onChange={() => setChosenId(item._id)}
              />
              <span>
                <span className='checkoutOptionName'>{item.name}</span>
                <span className='checkoutOptionDetail'>
                  {formatAddress(item)}
                </span>
                <span className='checkoutOptionDetail'>{item.mobile}</span>
              </span>
            </label>
          ))}
          {showForm ? (
            <AddressForm
              onSaved={async () => {
                await dispatch(userDetail())
                setChosenId(null)
                setAdding(false)
              }}
              onCancel={addresses.length > 0 ? () => setAdding(false) : undefined}
            />
          ) : (
            <button type='button' className='checkoutAdd' onClick={() => setAdding(true)}>
              <FaPlus /> Add a new address
            </button>
          )}
        </section>
        <section className='checkoutCard'>
          <h2>Payment</h2>
          <label className='checkoutOption selected'>
            <input type='radio' name='payment' checked readOnly />
            <span>
              <span className='checkoutOptionName'>Cash on delivery</span>
              <span className='checkoutOptionDetail'>Pay when your order arrives.</span>
            </span>
          </label>
        </section>
      </div>

      <section className='checkoutCard checkoutSummary'>
        <h2>Order summary</h2>
        {items.map((item) => (
          <div key={item._id} className='checkoutItem'>
            <img src={item.productId.images?.[0]?.url} alt='' />
            <span className='checkoutItemInfo'>
              {item.productId.title}
              <span className='checkoutOptionDetail'>
                {item.size} × {item.quantity}
              </span>
            </span>
            <span>{formatPrice(discountedUnitPrice(item.productId) * item.quantity)}</span>
          </div>
        ))}
        <p className='checkoutRow'>
          <span>Subtotal</span>
          <span>{formatPrice(Cart.totalPrice)}</span>
        </p>
        <p className='checkoutRow'>
          <span>Delivery</span>
          <span className='checkoutFree'>Free</span>
        </p>
        <p className='checkoutRow checkoutTotal'>
          <span>Total</span>
          <span>{formatPrice(Cart.totalPrice)}</span>
        </p>
        <p className='checkoutOptionDetail'>Delivery by {deliveryDate()}</p>
        <Button
          className='checkoutPlace'
          title={placing ? 'Placing your order…' : 'Place Order'}
          onClick={placeOrder}
          disabled={placing || !selected}
        />
        {!selected && <p className='checkoutHint'>Save a delivery address to place your order.</p>}
      </section>
    </div>
  )
}

export default Checkout

import { useEffect, useState } from 'react'
import './Cart.css'
import { formatPrice, discountedUnitPrice } from '../../utils/price'
import { deliveryDate } from '../../utils/date'
import { HiMiniMinus } from 'react-icons/hi2'
import { IoAdd } from 'react-icons/io5'
import { MdDelete } from 'react-icons/md'
import { IoMdHeart } from 'react-icons/io'
import Button from '../Button/Button'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { addToCartProduct, deleteProductFromCart, getCart } from '../../services/Cart/CartAction'
import { toast } from 'react-toastify'
import ClipLoader from 'react-spinners/ClipLoader'
import { addProductInWishlist } from '../../services/Products/ProductsActions'
import { getWishlist } from '../../services/Wishlist/WishlistAction'
import Cookies from 'js-cookie'

const AddToCart = () => {
  const dispatch = useDispatch()
  const store = useStore()
  const signedIn = Boolean(Cookies.get('LovepetUserToken'))
  const [fetched, setFetched] = useState(!signedIn)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (signedIn) {
      Promise.resolve(dispatch(getCart())).then((error) => {
        setFailed(Boolean(error))
        setFetched(true)
      })
    }
  }, [dispatch, signedIn])

  const { Cart, loading } = useSelector((state) => state.cart)
  const items = (signedIn && Cart?.products) || []

  const changeQuantity = async (change, item) => {
    const data = {
      productId: item.productId._id,
      quantity: change,
      color: item.color,
      size: item.size,
    }
    const error = await dispatch(addToCartProduct(data))
    if (error) toast.error(error.message || 'Could not update quantity')
    await dispatch(getCart())
  }

  // One action at a time: a second click on "Move to Wishlist" would toggle the
  // product back out of the wishlist.
  const once = async (action) => {
    if (busy) return
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  const deleteProduct = async (id) => {
    const error = await dispatch(deleteProductFromCart(id))
    await dispatch(getCart())
    if (error) {
      toast.error(error.message || 'Could not remove the item')
      return
    }
    toast.success('Removed from cart')
  }

  // “移到收藏”：加入收藏后从购物车删掉这一行
  const moveToWishlist = async (item) => {
    const productId = item.productId._id
    // 先拿最新的收藏列表再判断：页面上的列表可能还没加载完
    await dispatch(getWishlist())
    const latest = store.getState().wishlist.Wishlist?.wishlist || []
    const isAlreadyInWishlist = latest.some((p) => (p?._id || p) === productId)
    if (!isAlreadyInWishlist) {
      // 后端这个接口是“切换”，已在收藏里时不能再调，否则会被移出收藏
      const error = await dispatch(addProductInWishlist(productId))
      if (error) {
        toast.error(error.message || 'Could not add to your wishlist')
        return
      }
    }
    const error = await dispatch(deleteProductFromCart(item._id))
    await Promise.all([dispatch(getCart()), dispatch(getWishlist())])
    if (error) {
      toast.error(error.message || 'Added to your wishlist, but could not remove it from the cart')
      return
    }
    toast.success('Moved to your wishlist')
  }

  if (!fetched && items.length === 0) {
    return (
      <div className='cartMessage'>
        <ClipLoader color='#52ab98' size={35} aria-label='Loading your cart' />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className='cartMessage'>
        <img src='/images/illustrations/empty-cart.webp' alt='' width='200' height='200' />
        <p className='cartMessageText'>
          {failed ? 'We couldn\u2019t load your cart. Please refresh the page.' : 'Your cart is empty'}
        </p>
        <Button
          widthButton='200px'
          navigation={signedIn ? '/store' : '/login'}
          title={signedIn ? 'Shop Now' : 'Login'}
        />
      </div>
    )
  }

  return (
    <div className='cartPage'>
      <section className='cartItems'>
        <h1 className='cartHeading'>Your Cart</h1>
        {items.map((item) => {
          const product = item.productId
          const colour = item.color?.split('-')
          const inStock = product.quantity >= item.quantity
          return (
            <article key={item._id} className='cartItem'>
              <Link to={`/productdetail/${product._id}`} className='cartItemImage'>
                <img src={product.images?.[0]?.url} alt={product.title} />
              </Link>
              <div className='cartItemInfo'>
                <Link to={`/productdetail/${product._id}`} className='cartItemTitle'>
                  {product.title}
                </Link>
                <p className='cartItemOptions'>
                  <span>Size: {item.size}</span>
                  {colour && (
                    <span className='cartItemColour'>
                      Colour:
                      <span className='cartSwatch' style={{ backgroundColor: colour[1] }} />
                      {colour[0]}
                    </span>
                  )}
                </p>
                <p className={inStock ? 'cartStock' : 'cartStock out'}>
                  {inStock ? 'In stock' : `Only ${product.quantity} left in stock`}
                </p>
              </div>
              <div className='cartItemPrice'>
                <p className='cartPrice'>
                  {formatPrice(discountedUnitPrice(product) * item.quantity)}
                </p>
                {product.discount > 0 && (
                  <p className='cartOldPrice'>
                    <s>{formatPrice(product.price * item.quantity)}</s>
                    <span className='cartDiscount'>{product.discount}% off</span>
                  </p>
                )}
              </div>
              <div className='cartItemActions'>
                <div className='cartQuantity'>
                  <button
                    type='button'
                    aria-label='Decrease quantity'
                    disabled={loading || item.quantity < 2}
                    onClick={() => changeQuantity(-1, item)}
                  >
                    <HiMiniMinus />
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type='button'
                    aria-label='Increase quantity'
                    disabled={loading}
                    onClick={() => changeQuantity(1, item)}
                  >
                    <IoAdd />
                  </button>
                </div>
                <button type='button' className='cartMove' disabled={busy} onClick={() => once(() => moveToWishlist(item))}>
                  <IoMdHeart /> Move to Wishlist
                </button>
                <button type='button' className='cartDelete' disabled={busy} onClick={() => once(() => deleteProduct(item._id))}>
                  <MdDelete /> Delete
                </button>
              </div>
            </article>
          )
        })}
      </section>

      <section className='cartSummary'>
        <h2 className='cartSummaryHeading'>Order summary</h2>
        <p className='cartRow'>
          <span>Subtotal</span>
          <span>{formatPrice(Cart.totalPrice)}</span>
        </p>
        <p className='cartRow'>
          <span>Delivery</span>
          <span className='cartFree'>Free</span>
        </p>
        <p className='cartRow cartTotal'>
          <span>Total</span>
          <span>{formatPrice(Cart.totalPrice)}</span>
        </p>
        <p className='cartDeliveryDate'>Delivery by {deliveryDate()}</p>
        <Button className='cartCheckout' title='Proceed to Checkout' navigation='/checkout' />
        <Link to='/store' className='cartContinue'>
          Continue Shopping
        </Link>
      </section>
    </div>
  )
}

export default AddToCart

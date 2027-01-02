import './ProductDetail.css'
import { FaRegHeart, FaHeart } from 'react-icons/fa'
import ReactStars from 'react-rating-stars-component'
import { PLACEHOLDER_IMAGE, showPlaceholder } from '../../utils/productImage'
import { formatPrice, discountedUnitPrice } from '../../utils/price'
import { useEffect, useState } from 'react'
import Button from '../Button/Button.jsx'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useDispatch, useSelector } from 'react-redux'
import { addProductInWishlist, getProductById } from '../../services/Products/ProductsActions.jsx'
import ClipLoader from 'react-spinners/ClipLoader'
import Cookies from 'js-cookie'
import { userDetail } from '../../services/Authentication/authAction.jsx'
import { addToCartProduct, getCart } from '../../services/Cart/CartAction.jsx'

// With a single option there is nothing to choose, so it is selected already.
const onlyOption = (options) => (options?.length === 1 ? options[0] : '')

const ProductDetail = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { id: productId } = useParams()

  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savingWishlist, setSavingWishlist] = useState(false)
  const [image, setImage] = useState('')
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')

  const product = useSelector((state) => state.product.aProduct)
  const user = useSelector((state) => state.auth.userInformation)
  // After a failed request the store may still hold the previous product.
  const productFound = Boolean(product?._id) && product._id === productId
  const signedIn = () => Boolean(Cookies.get('LovepetUserToken'))
  const inWishlist =
    signedIn() && Boolean(user?.wishlist?.some((item) => (item?._id || item) === productId))

  useEffect(() => {
    let current = true
    setLoading(true)
    setImage('')
    dispatch(getProductById(productId)).then((error) => {
      if (!current) return
      setFailed(Boolean(error) && !error.notFound)
      setLoading(false)
    })
    if (signedIn()) dispatch(userDetail())
    return () => {
      current = false
    }
  }, [productId, dispatch])

  useEffect(() => {
    setSize(productFound ? onlyOption(product.size) : '')
    setColor(productFound ? onlyOption(product.color) : '')
  }, [productFound, product])

  const requireLogin = (message) => {
    if (signedIn()) return true
    toast.info(message)
    navigate('/login', { state: { from: location.pathname } })
    return false
  }

  const toggleWishlist = async () => {
    if (!requireLogin('Please log in to use your wishlist')) return
    // The API toggles, so a double click would add and remove again.
    if (savingWishlist) return
    setSavingWishlist(true)
    const error = await dispatch(addProductInWishlist(productId))
    setSavingWishlist(false)
    if (error) {
      toast.error(error.message || 'Could not update your wishlist')
      return
    }
    toast.success(inWishlist ? 'Removed from your wishlist' : 'Added to your wishlist')
    dispatch(userDetail())
  }

  const addToCart = async () => {
    if (!requireLogin('Please log in to add items to your cart')) return
    if (!size) {
      toast.error('Please choose a size')
      return
    }
    if (!color) {
      toast.error('Please choose a colour')
      return
    }
    setSaving(true)
    const error = await dispatch(addToCartProduct({ productId, quantity: 1, color, size }))
    setSaving(false)
    if (error) {
      toast.error(error.message || 'Could not add to cart')
      return
    }
    toast.success('Added to cart')
    dispatch(getCart())
  }

  if (loading) {
    return (
      <div className='productDetailMessage'>
        <ClipLoader color='#52ab98' size={35} aria-label='Loading product' />
      </div>
    )
  }

  if (!productFound) {
    return (
      <div className='productDetailMessage'>
        <img src='/images/illustrations/no-results.webp' width={240} height={192} alt='' />
        <p className='text-lg font-medium'>
          {failed
            ? 'We couldn\u2019t load this product. Please refresh the page.'
            : 'Sorry, this product could not be found.'}
        </p>
        <Button widthButton='200px' title='Back to Store' navigation='/store' />
      </div>
    )
  }

  const images = product.images || []
  const discount = Number(product.discount) || 0
  const rating = Number(product.totalRatings) || 0
  const ratingCount = product.ratings?.length || 0
  const inStock = product.quantity > 0

  return (
    <section className='product-detail-container'>
      <nav className='product-breadcrumb' aria-label='Breadcrumb'>
        <Link to='/store'>Store</Link>
        {product.category && (
          <>
            <span aria-hidden='true'>/</span>
            <Link to={`/store?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
          </>
        )}
      </nav>

      <div className='product-detail-content'>
        <div className='product-detail-left'>
          <div className='product-main-image'>
            <img
              src={image || images[0]?.url || PLACEHOLDER_IMAGE}
              alt={product.title}
              className='main-product-image'
              onError={showPlaceholder}
            />
            <button
              type='button'
              onClick={toggleWishlist}
              className='wishlist-icon'
              aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              aria-pressed={inWishlist}
            >
              {inWishlist ? <FaHeart color='#FF6008' size={20} /> : <FaRegHeart size={20} />}
            </button>
          </div>
          {images.length > 1 && (
            <div className='product-thumbnails'>
              {images.map((item, index) => (
                <button
                  key={item.url}
                  type='button'
                  aria-label={`Show image ${index + 1}`}
                  onClick={() => setImage(item.url)}
                  className={`thumbnail ${(image || images[0].url) === item.url ? 'selected' : ''}`}
                >
                  <img src={item.url} alt='' className='thumbnail-img' />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className='product-detail-right'>
          <p className='product-brand'>{product.brand}</p>
          <h1 className='product-title'>{product.title}</h1>
          <div className='product-rating'>
            {rating > 0 ? (
              <>
                <ReactStars key={rating} edit={false} count={5} value={rating} size={20} activeColor='#FFA534' />
                <span>
                  {rating} out of 5{ratingCount > 0 && ` (${ratingCount} ${ratingCount === 1 ? 'rating' : 'ratings'})`}
                </span>
              </>
            ) : (
              <span>No ratings yet</span>
            )}
          </div>

          <p className='product-price'>
            <span className='price'>{formatPrice(discountedUnitPrice(product))}</span>
            {discount > 0 && (
              <>
                <s className='discounted-price'>{formatPrice(product.price)}</s>
                <span className='discount'>{discount}% off</span>
              </>
            )}
          </p>

          <p className='product-description'>{product.description}</p>

          <div className='product-options'>
            <label className='size-selector'>
              <span className='option-label'>Size</span>
              <select value={size} onChange={(e) => setSize(e.target.value)}>
                <option value=''>Select size</option>
                {product.size?.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <div role='group' aria-label='Colour'>
              <p className='option-label'>
                Colour{color && <span className='option-value'>: {color.split('-')[0]}</span>}
              </p>
              <div className='color-selector'>
                {product.color?.map((item) => {
                  const [name, code] = item.split('-')
                  return (
                    <button
                      key={item}
                      type='button'
                      title={name}
                      aria-label={name}
                      aria-pressed={color === item}
                      onClick={() => setColor(item)}
                      className={`color-option ${color === item ? 'selected' : ''}`}
                      style={{ backgroundColor: code }}
                    />
                  )
                })}
              </div>
            </div>
          </div>

          <p className={`product-stock ${inStock ? '' : 'out'}`}>{inStock ? 'In stock' : 'Out of stock'}</p>

          <div className='product-actions'>
            <Button
              title={saving ? 'Adding…' : 'Add to Cart'}
              onClick={addToCart}
              disabled={saving || !inStock}
              className='product-action'
            />
            <Button
              title={inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
              onClick={toggleWishlist}
              className='product-action'
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export default ProductDetail

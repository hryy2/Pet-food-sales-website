import './Wishlist.css'
import ProductCard from '../../Components/ProductCard/ProductCard'
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getWishlist } from '../../services/Wishlist/WishlistAction'
import ClipLoader from 'react-spinners/ClipLoader'
import Button from '../Button/Button'
import Cookies from 'js-cookie'
import { TOKEN_COOKIE } from '../../utils/AxiosConfig'

const Wishlist = () => {
  const dispatch = useDispatch()
  const signedIn = Boolean(Cookies.get(TOKEN_COOKIE))
  // Nothing to load for a guest; otherwise wait before saying the list is empty.
  const [loaded, setLoaded] = useState(!signedIn)
  const [failed, setFailed] = useState(false)
  // Products deleted from the shop come back as null.
  const items = (useSelector((state) => state.wishlist.Wishlist)?.wishlist || []).filter((item) => item?._id)

  useEffect(() => {
    if (signedIn) {
      dispatch(getWishlist()).then((error) => {
        setFailed(Boolean(error))
        setLoaded(true)
      })
    }
  }, [dispatch, signedIn])

  if (!loaded && items.length === 0) {
    return (
      <div className='wishlistMessage'>
        <ClipLoader color='#52ab98' size={35} aria-label='Loading your wishlist' />
      </div>
    )
  }

  if (failed && items.length === 0) {
    return (
      <div className='wishlistMessage'>
        <p className='wishlistMessageText'>We couldn&rsquo;t load your wishlist. Please refresh the page.</p>
      </div>
    )
  }

  if (!signedIn || items.length === 0) {
    return (
      <div className='wishlistMessage'>
        <img src='/images/illustrations/empty-wishlist.webp' width={240} height={192} alt='' />
        <p className='wishlistMessageText'>
          {signedIn ? 'Your wishlist is empty' : 'Log in to see your wishlist'}
        </p>
        <Button widthButton='200px' navigation={signedIn ? '/store' : '/login'} title={signedIn ? 'Visit Store' : 'Login'} />
      </div>
    )
  }

  return (
    <section className='wishlistPage'>
      <h1 className='wishlistHeading'>My Wishlist</h1>
      <div className='wishlistGrid'>
        {items.map((item) => (
          <ProductCard key={item._id} data={item} />
        ))}
      </div>
    </section>
  )
}

export default Wishlist

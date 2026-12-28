import React, { useState, useEffect } from 'react'
import './UserProfile.css'
import { FaAddressCard, FaRegHeart } from 'react-icons/fa'
import { RiLockPasswordFill } from 'react-icons/ri'
import { FiShoppingCart } from 'react-icons/fi'
import { FaBasketShopping } from 'react-icons/fa6'
import { MdOutlineAccountCircle, MdOutlineLogout } from 'react-icons/md'
import { IoClose, IoMenu } from 'react-icons/io5'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import ClipLoader from 'react-spinners/ClipLoader'
import Cookies from 'js-cookie'
import MyAccount from '../MyAccount/MyAccount'
import ChangePassword from '../ChangePassword/ChangePassword'
import ManageAddress from '../ManageAddress/ManageAddress'
import MyOrder from '../MyOrder/MyOrder'
import { userDetail } from '../../services/Authentication/authAction'
import { logout } from '../../store/Store'

const TABS = [
  { head: 'My Account', icon: <MdOutlineAccountCircle />, content: MyAccount },
  { head: 'My Orders', icon: <FaBasketShopping />, content: MyOrder },
  { head: 'My Cart', icon: <FiShoppingCart />, path: '/cart' },
  { head: 'My Wishlist', icon: <FaRegHeart />, path: '/wishlist' },
  { head: 'Manage Addresses', icon: <FaAddressCard />, content: ManageAddress },
  { head: 'Change Password', icon: <RiLockPasswordFill />, content: ChangePassword },
]

const UserProfile = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [searchParams] = useSearchParams()
  const [menuOpen, setMenuOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const { userInformation } = useSelector((state) => state.auth)

  const tab = TABS.find((item) => item.content && item.head === searchParams.get('tab')) || TABS[0]
  const Content = tab.content

  useEffect(() => {
    Promise.resolve(dispatch(userDetail())).then((error) => {
      if (error && !Cookies.get('LovepetUserToken')) {
        // The session has ended on the server.
        dispatch(logout())
        navigate('/login', { replace: true, state: { from: '/userprofile' } })
        return
      }
      setFailed(Boolean(error))
    })
  }, [dispatch, navigate])

  const signOut = () => {
    Cookies.remove('LovepetUserToken')
    navigate('/login')
    dispatch(logout())
  }

  if (!userInformation) {
    return (
      <div className='profileMessage'>
        {failed ? (
          <p>We couldn&rsquo;t load your account. Please refresh the page.</p>
        ) : (
          <ClipLoader color='#52ab98' size={35} aria-label='Loading your account' />
        )}
      </div>
    )
  }

  return (
    <div className='profilePage'>
      <aside className='profileSide'>
        <div className='profileUser'>
          <img src='/images/illustrations/avatar.webp' alt='' />
          <p>
            Hello, {userInformation.firstName} {userInformation.lastName}
          </p>
          <button
            type='button'
            className='profileToggle'
            aria-expanded={menuOpen}
            aria-controls='profile-menu'
            aria-label={menuOpen ? 'Close account menu' : 'Open account menu'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <IoClose /> : <IoMenu />}
          </button>
        </div>
        <nav id='profile-menu' className={menuOpen ? 'profileMenu open' : 'profileMenu'} aria-label='Account'>
          {TABS.map((item) => (
            <Link
              key={item.head}
              to={item.path || `/userprofile?tab=${encodeURIComponent(item.head)}`}
              className={item === tab ? 'profileTab active' : 'profileTab'}
              aria-current={item === tab ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {item.icon} {item.head}
            </Link>
          ))}
          <button type='button' className='profileTab' onClick={signOut}>
            <MdOutlineLogout /> Log Out
          </button>
        </nav>
      </aside>
      <section className='profileContent'>
        <Content />
      </section>
    </div>
  )
}

export default UserProfile

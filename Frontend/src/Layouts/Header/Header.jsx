
import { NavLink } from 'react-router-dom'
import logo from '../../assets/images/logo.png'
import './Header.css'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { RiSearchLine, RiMenuLine, RiCloseLine } from 'react-icons/ri'
import { pages } from '../../assets/ImportantData/pagesNameAndPath'
import { useDispatch, useSelector } from 'react-redux'
import { getAllCategory, getCategory } from '../../services/Category/CategoryActions'
import { getCart } from '../../services/Cart/CartAction'
import debounce from 'lodash.debounce'
import Cookies from 'js-cookie'
import { Link } from 'react-router-dom'
import { baseUrl } from '../../utils/baseUrl'

const Header = ({ setSearchResults, searchResults }) => {
  const location = useLocation();
  const token = Cookies.get('LovepetUserToken');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [hamBurger, setHamBurger] = useState(false);
  const [SearchDiv, setSearchDiv] = useState(true);
  const divRef = useRef(null);
  const [query, setQuery] = useState('');

  // 获取商品和购物车数据
  useEffect(() => {
    dispatch(getAllCategory());
    dispatch(getCart());
  }, [dispatch]);


  const debouncedDispatch = debounce(async (value) => {
    if (value) {
      try {
        const response = await fetch(`${baseUrl}/product/search?query=${encodeURIComponent(value)}`);
        const data = await response.json();
        setSearchResults(data.data);  // Pass search results to parent
      } catch (err) {
        console.error('Error fetching search results:', err);
      }
    }
  }, 200);

 useEffect(() => {
    if (query.trim() !== '') {
      debouncedDispatch(query);
    } else {
      setSearchResults([]);  // 如果没有搜索内容，清空搜索结果
    }
    return () => debouncedDispatch.cancel();
  }, [query, setSearchResults]); // 将setSearchResults作为依赖传入

  const cart = useSelector((state) => state.cart.Cart);
  // const searchResults = useSelector((state) => state.product.productsByKeyword);  // 获取搜索结果
  const isLoginPage = location.pathname === '/login';

  useEffect(() => {
    function handleClickOutside(event) {
      if (divRef.current && !divRef.current.contains(event.target)) {
        setSearchDiv(false);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  // 按 Esc 关闭移动端菜单
  useEffect(() => {
    if (!hamBurger) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') setHamBurger(false);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [hamBurger]);

  return (
    <div className='w-[screen]'>
      <nav className='z-20 shadow navBar md:block md:items-center bg-[#00205B]'>
        <div className='justify-between block p-4 md:p-4 md:flex first'>
          <div className='flex flex-wrap items-center md:w-full box'>
            <div className='flex items-center box1' onClick={() => navigate('/')}>
              <img className='inline h-6 md:h-8 logo' src={logo} alt='' />
              <span className="text-xl md:text-2xl name">
                <Link to="/">
                  <b style={{
                    fontSize: 50,
                    color: 'white',
                    fontFamily: "'Pacifico', cursive",
                    letterSpacing: '1px',
                    textShadow: '2px 2px 6px rgba(0, 0, 0, 0.4)'
                  }}>
                    Lovepet
                  </b>
                </Link>
              </span>
            </div>
            <div ref={divRef} className='md:flex-1 order-2 flex-[100%] min-w-0'>
              <div
                onClick={() => setSearchDiv(true)}
                className='flex items-center md:my-0 mt-3 justify-between searchBox'
              >
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    debouncedDispatch(e.target.value);
                  }}
                  placeholder="Search for products..."
                  className="w-full px-4 py-2 rounded-full focus:outline-none"
                />
                <span
                  className='text-xl p-[10px] md:p-2 md:text-2xl searchIcon cursor-pointer'
                  onClick={() => {
                    debouncedDispatch(query);
                    setSearchDiv(true);
                  }}
                >
                  <RiSearchLine color='black' />
                </span>
                {SearchDiv && searchResults?.length > 0 && (
                  <div className='searchField bg-white rounded shadow-md mt-2 p-2'>
                    {searchResults.slice(0, 10).map((item) => (
                      <p
                        key={item._id}
                        onClick={() => navigate(`/productdetail/${item._id}`)}
                        className='searchValue cursor-pointer hover:bg-gray-100 p-2 rounded flex items-center'
                      >
                        <RiSearchLine size={14} color='grey' />
                        &nbsp;&nbsp;{item.title}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className='flex-col items-end justify-end flex-1 md:flex-none order-1 md:flex md:order-3 box3'>
              <div className='flex justify-end gap-1 md:gap-1 items-center pr-2'>
                {/* Wishlist */}
                <div className="header-icon-group" onClick={() => navigate('/wishlist')}>
                  <img src='/images/wishlist.png' alt="Wishlist" className="icon" />
                  <span className="icon-text text-white">Wishlist</span>
                </div>
                {/* Cart */}
                <div className="header-icon-group relative" onClick={() => navigate('/cart')}>
                  <img src='/images/cart2.png' alt="Cart" className="icon" />
                  {cart?.products?.length > 0 && token && (
                    <div className="cart-badge">{cart.products.length}</div>
                  )}
                  <span className="icon-text text-white">Cart</span>
                </div>
                {/* Profile */}
                {token ? (
                  <div className="header-icon-group" onClick={() => navigate('/userprofile?tab=My Account')}>
                    <img src='/images/personal.png' alt="Profile" className="icon" />
                    <span className="icon-text text-white">Profile</span>
                  </div>
                ) : (
                  !isLoginPage && (
                    <div className="header-icon-group" onClick={() => navigate('/login')}>
                      <img src='/images/user.png' alt="Login" className="icon" />
                      <span className="icon-text text-white">Login</span>
                    </div>
                  )
                )}
                {/* 移动端菜单按钮 */}
                <button
                  type='button'
                  className='menu-toggle md:hidden'
                  aria-label={hamBurger ? 'Close menu' : 'Open menu'}
                  aria-expanded={hamBurger}
                  aria-controls='mobile-nav'
                  onClick={() => setHamBurger((open) => !open)}
                >
                  {hamBurger ? (
                    <RiCloseLine size={28} color='white' aria-hidden='true' />
                  ) : (
                    <RiMenuLine size={28} color='white' aria-hidden='true' />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
        <ul
          id='mobile-nav'
          className={`navSecond bg-[#004AAD] md:flex md:justify-center md:items-center z-[1] md:z-auto absolute md:static w-full left-0 md:w-auto py-2 md:py-0 pl-7 md:pl-0 transition-all ease-out duration-500 md:opacity-100 md:visible md:pointer-events-auto ${hamBurger ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}
        >
          {hamBurger && !isLoginPage && (
            <div className='flex items-center justify-between md:hidden'>
              {!isLoginPage && !token && (
                <li className='mx-6 my-4 hamlink md:my-0 text-white font-semibold'>
                  <NavLink onClick={() => setHamBurger(false)} to='/login'>
                    Login
                  </NavLink>
                </li>
              )}
              {token && (
                <li className='mx-6 my-4 hamlink md:my-0 text-white font-semibold'>
                  <NavLink onClick={() => setHamBurger(false)} to='/userProfile'>
                    Profile
                  </NavLink>
                </li>
              )}
            </div>
          )}

          {pages.map((item) => (
            <div key={item.name} className='flex items-center justify-between'>
              <li className='mx-6 my-4 link md:my-0 text-white font-semibold'>
                <NavLink
                  onClick={() => setHamBurger(false)}
                  className={({ isActive }) => `nav-link ${isActive ? 'underline' : ''}`}
                  to={`${item.route}`}
                >
                  {item.name}
                </NavLink>
              </li>
            </div>
          ))}
        </ul>
      </nav>
    </div>
  );
};

export default Header;

import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import logo from '../../assets/images/logo.png'
import './Header.css'
import { useState, useEffect, useRef } from 'react'
import { RiSearchLine, RiMenuLine, RiCloseLine } from 'react-icons/ri'
import { pages } from '../../assets/ImportantData/pagesNameAndPath'
import { useDispatch, useSelector } from 'react-redux'
import { getCart } from '../../services/Cart/CartAction'
import Cookies from 'js-cookie'
import { baseUrl } from '../../utils/baseUrl'

const MAX_SUGGESTIONS = 8

const Header = () => {
  const location = useLocation();
  const token = Cookies.get('LovepetUserToken');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [hamBurger, setHamBurger] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  // null = no answer for the current text yet, [] = nothing found
  const [suggestions, setSuggestions] = useState(null);
  const [query, setQuery] = useState('');
  const divRef = useRef(null);

  // Guests have no cart on the server; asking for it only gives a 401.
  useEffect(() => {
    if (token) dispatch(getCart());
  }, [dispatch, token]);

  // Suggestions while typing. The cleanup cancels the pending request, so an
  // old answer can never replace the results of a newer one.
  useEffect(() => {
    const text = query.trim();
    setSuggestions(null);
    if (!text) return undefined;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`${baseUrl}/product/search?query=${encodeURIComponent(text)}`);
        const data = await response.json();
        // The backend answers 404 with a message when nothing matches.
        if (!response.ok && response.status !== 404) return;
        if (current) setSuggestions(Array.isArray(data.data) ? data.data : []);
      } catch (err) {
        // Offline: no suggestions; submitting shows the error on the store page.
      }
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);

  // A new page starts with a closed menu and an empty search box.
  useEffect(() => {
    setHamBurger(false);
    setShowSuggestions(false);
    setQuery('');
  }, [location.pathname, location.search]);

  const submitSearch = (event) => {
    event.preventDefault();
    const text = query.trim();
    if (text) navigate(`/store?search=${encodeURIComponent(text)}`);
  };

  const cart = useSelector((state) => state.cart.Cart);
  const isLoginPage = location.pathname === '/login';

  useEffect(() => {
    function handleClickOutside(event) {
      if (divRef.current && !divRef.current.contains(event.target)) {
        setShowSuggestions(false);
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
    <header>
      <nav className='z-20 shadow navBar md:block md:items-center bg-[#00205B]'>
        <div className='justify-between block p-4 md:p-4 md:flex first'>
          <div className='flex flex-wrap items-center md:w-full box'>
            <Link to='/' className='flex items-center box1'>
              <img className='inline h-6 md:h-8 logo' src={logo} alt='' />
              <span className='name'>
                <b>Lovepet</b>
              </span>
            </Link>
            <div ref={divRef} className='md:flex-1 order-2 flex-[100%] min-w-0'>
              <form
                role='search'
                onSubmit={submitSearch}
                className='flex items-center md:my-0 mt-3 justify-between searchBox'
              >
                <input
                  type='text'
                  value={query}
                  maxLength={100}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder='Search for products...'
                  aria-label='Search for products'
                  className='w-full px-4 py-2 rounded-full focus:outline-none'
                />
                <button type='submit' className='searchIcon' aria-label='Search'>
                  <RiSearchLine color='black' aria-hidden='true' />
                </button>
                {showSuggestions && query.trim() && suggestions && (
                  <div className='searchField'>
                    {suggestions.length === 0 && (
                      <p className='searchEmpty'>No products found for &ldquo;{query.trim()}&rdquo;</p>
                    )}
                    {suggestions.slice(0, MAX_SUGGESTIONS).map((item) => (
                      <Link key={item._id} to={`/productdetail/${item._id}`} className='searchValue'>
                        <RiSearchLine size={14} color='grey' aria-hidden='true' />
                        <span>{item.title}</span>
                      </Link>
                    ))}
                    {suggestions.length > MAX_SUGGESTIONS && (
                      <button type='submit' className='searchAll'>
                        See all results
                      </button>
                    )}
                  </div>
                )}
              </form>
            </div>
            <div className='flex-col items-end justify-end flex-1 md:flex-none order-1 md:flex md:order-3 box3'>
              <div className='flex justify-end gap-1 md:gap-1 items-center pr-2'>
                <Link to='/wishlist' className='header-icon-group' aria-label='Wishlist'>
                  <img src='/images/wishlist.png' alt='' className='icon' />
                  <span className='icon-text'>Wishlist</span>
                </Link>
                <Link to='/cart' className='header-icon-group' aria-label='Cart'>
                  <img src='/images/cart2.png' alt='' className='icon' />
                  {cart?.products?.length > 0 && token && (
                    <span className='cart-badge'>{cart.products.length}</span>
                  )}
                  <span className='icon-text'>Cart</span>
                </Link>
                <Link
                  to={token ? '/userprofile?tab=My Account' : '/login'}
                  className='header-icon-group'
                  aria-label={token ? 'Profile' : 'Login'}
                >
                  <img src='/images/user.png' alt='' className='icon' />
                  <span className='icon-text'>{token ? 'Profile' : 'Login'}</span>
                </Link>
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
    </header>
  );
};

export default Header;

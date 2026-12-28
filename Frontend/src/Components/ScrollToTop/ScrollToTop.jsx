import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// React Router keeps the scroll position when the page changes. Start new
// pages at the top, but leave Back and Forward to the browser.
const ScrollToTop = () => {
  const { pathname, search } = useLocation()
  const navigationType = useNavigationType()
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, search, navigationType])
  return null
}

export default ScrollToTop

import React from 'react'
import Cookies from 'js-cookie'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

// Pages that need an account. Guests go to the login page, which sends them
// back to the page they asked for.
const PrivateLayout = () => {
  const { pathname, search } = useLocation()
  if (!Cookies.get('LovepetUserToken')) {
    return <Navigate to='/login' replace state={{ from: `${pathname}${search}` }} />
  }
  return <Outlet />
}

export default PrivateLayout

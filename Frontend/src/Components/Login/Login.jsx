import { IoLockClosedOutline } from 'react-icons/io5'
import { MdMailOutline } from 'react-icons/md'
import React, { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import Cookies from 'js-cookie'
import Button from '../Button/Button'
import { AuthCard, AuthField } from '../AuthForm/AuthForm'
import { userLogin } from '../../services/Authentication/authAction.jsx'
import { sendOtpForgotPassword } from '../../services/Verification/VerifyAction.jsx'
import OtpForgotPassword from '../OtpForgotPassword/OtpForgotPassword.jsx'

const Login = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { state } = useLocation()
  // The page that asked the visitor to log in, or the homepage.
  const returnTo = typeof state?.from === 'string' ? state.from : '/'

  const [alreadySignedIn] = useState(() => Boolean(Cookies.get('LovepetUserToken')))
  const [email, setEmail] = useState(state?.email || '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetEmail, setResetEmail] = useState(null)

  const login = async (event) => {
    event.preventDefault()
    if (busy) return
    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }
    setBusy(true)
    setError('')
    const failure = await dispatch(userLogin({ email: email.trim(), password }))
    setBusy(false)
    if (failure) {
      setError(failure.error || failure.message || 'Could not log in, please try again')
      return
    }
    toast.success('Login Successful')
    navigate(returnTo, { replace: true })
  }

  const forgotPassword = async () => {
    if (busy) return
    if (!email.trim()) {
      setError('Enter your email first, then choose "Forgot password?".')
      return
    }
    setBusy(true)
    setError('')
    const failure = await dispatch(sendOtpForgotPassword(email.trim()))
    setBusy(false)
    if (failure) {
      setError(failure.message || 'Could not send the code, please try again')
    } else {
      setResetEmail(email.trim())
    }
  }

  if (alreadySignedIn) {
    return <Navigate to={returnTo} replace />
  }

  if (resetEmail) {
    return <OtpForgotPassword email={resetEmail} onDone={() => setResetEmail(null)} />
  }

  return (
    <AuthCard title='Sign In to Your Account' error={error} onSubmit={login}>
      <AuthField
        label='Email'
        icon={<MdMailOutline />}
        type='text'
        inputMode='email'
        autoCapitalize='none'
        autoComplete='email'
        placeholder='Enter your email'
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <AuthField
        label='Password'
        icon={<IoLockClosedOutline />}
        type='password'
        autoComplete='current-password'
        placeholder='Enter your password'
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <p className='authForgot'>
        <button type='button' className='authLink' onClick={forgotPassword}>
          Forgot password?
        </button>
      </p>
      <Button type='submit' className='authSubmit' title={busy ? 'Please wait…' : 'Sign in'} disabled={busy} />
      <p className='authFooter'>
        Don&rsquo;t have an account?{' '}
        <Link to='/signup' state={state} className='authLink'>
          Sign up
        </Link>
      </p>
    </AuthCard>
  )
}

export default Login

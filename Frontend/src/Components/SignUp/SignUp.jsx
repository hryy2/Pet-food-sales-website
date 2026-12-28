import { IoLockClosedOutline } from 'react-icons/io5'
import { MdMailOutline, MdOutlinePhone } from 'react-icons/md'
import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../Button/Button'
import { AuthCard, AuthField } from '../AuthForm/AuthForm'
import { userRegister } from '../../services/Authentication/authAction.jsx'

const SignUp = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [values, setValues] = useState({ firstName: '', lastName: '', email: '', mobile: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const field = (name) => ({
    value: values[name],
    onChange: (e) => setValues((previous) => ({ ...previous, [name]: e.target.value })),
  })

  const problem = () => {
    const { firstName, lastName, email, mobile, password } = values
    if ([firstName, lastName, email, mobile].some((value) => !value.trim()) || !password) {
      return 'Please fill in every field.'
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Please enter a valid email address.'
    if (!/^[0-9 +]{8,15}$/.test(mobile.trim())) return 'Please enter a valid phone number.'
    if (password.length < 8) return 'Your password needs at least 8 characters.'
    return ''
  }

  const register = async (event) => {
    event.preventDefault()
    if (busy) return
    const message = problem()
    setError(message)
    if (message) return
    setBusy(true)
    const failure = await dispatch(userRegister({ ...values, email: values.email.trim() }))
    setBusy(false)
    if (failure) {
      setError(
        failure.message === 'User already exists'
          ? 'An account with this email or phone number already exists.'
          : failure.message || 'Could not create your account, please try again'
      )
      return
    }
    toast.success('Account created! Please log in.')
    navigate('/login', { state: { ...state, email: values.email.trim() } })
  }

  return (
    <AuthCard title='Create Your Account' error={error} onSubmit={register}>
      <div className='authRow'>
        <AuthField label='First name' placeholder='First name' autoComplete='given-name' {...field('firstName')} />
        <AuthField label='Last name' placeholder='Last name' autoComplete='family-name' {...field('lastName')} />
      </div>
      <AuthField
        label='Email'
        icon={<MdMailOutline />}
        type='text'
        inputMode='email'
        autoCapitalize='none'
        autoComplete='email'
        placeholder='Email'
        {...field('email')}
      />
      <AuthField
        label='Phone'
        icon={<MdOutlinePhone />}
        type='tel'
        autoComplete='tel'
        placeholder='Mobile'
        {...field('mobile')}
      />
      <AuthField
        label='Password'
        icon={<IoLockClosedOutline />}
        type='password'
        autoComplete='new-password'
        placeholder='At least 8 characters'
        {...field('password')}
      />
      <Button type='submit' className='authSubmit' title={busy ? 'Please wait…' : 'Sign up'} disabled={busy} />
      <p className='authFooter'>
        Already a member?{' '}
        <Link to='/login' state={state} className='authLink'>
          Login
        </Link>
      </p>
    </AuthCard>
  )
}

export default SignUp

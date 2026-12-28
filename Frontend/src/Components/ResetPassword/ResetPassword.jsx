import Button from '../Button/Button'
import { AuthCard, AuthField } from '../AuthForm/AuthForm'
import React, { useState } from 'react'
import { toast } from 'react-toastify'
import { useDispatch, useSelector } from 'react-redux'
import { resetForgottenPassword } from '../../services/Verification/VerifyAction'

const MIN_PASSWORD_LENGTH = 8

// Step 3 of "forgot password": choose a new password using the verified OTP.
const ResetPassword = ({ email, otp, onDone }) => {
  const dispatch = useDispatch()
  const loading = useSelector((state) => state.verify.loading)
  const [passwords, setPasswords] = useState({ newPassword: '', confirmPassword: '' })

  const handleChange = (e, field) => setPasswords((prev) => ({ ...prev, [field]: e.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    if (passwords.newPassword.length < MIN_PASSWORD_LENGTH) {
      toast.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
      return
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    const error = await dispatch(resetForgottenPassword({ email, otp, password: passwords.newPassword }))
    if (error) {
      toast.error(error.message || 'Could not reset your password')
      return
    }
    toast.success('Password reset, please sign in')
    onDone?.()
  }

  return (
    <AuthCard title='Choose a New Password' onSubmit={submit}>
      {[
        ['newPassword', 'New password'],
        ['confirmPassword', 'Confirm password'],
      ].map(([field, label]) => (
        <AuthField
          key={field}
          label={label}
          type='password'
          autoComplete='new-password'
          placeholder={label}
          value={passwords[field]}
          onChange={(e) => handleChange(e, field)}
        />
      ))}
      <Button type='submit' className='authSubmit' title='Reset password' disabled={loading} />
    </AuthCard>
  )
}

export default ResetPassword

import '../AuthForm/AuthForm.css'
import './ChangePassword.css'
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import Cookies from 'js-cookie'
import Button from '../Button/Button'
import { AuthField } from '../AuthForm/AuthForm'
import { updatePassword } from '../../services/Authentication/authAction'
import { logout } from '../../store/Store'

const ChangePassword = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const email = useSelector((state) => state.auth.userInformation?.email)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const update = async (event) => {
    event.preventDefault()
    if (busy) return
    const problem =
      (!currentPassword && 'Please enter your current password.') ||
      (newPassword.length < 8 && 'Your new password needs at least 8 characters.') ||
      (newPassword !== confirmPassword && 'The new passwords do not match.') ||
      ''
    setError(problem)
    if (problem) return
    setBusy(true)
    const failure = await dispatch(updatePassword({ currentPassword, newPassword }))
    setBusy(false)
    if (failure) {
      setError(failure.message || 'Could not update your password')
      return
    }
    // The server rejects every token issued before the change, this one included.
    Cookies.remove('LovepetUserToken')
    navigate('/login', { replace: true, state: { email } })
    dispatch(logout())
    toast.success('Password updated. Please log in again.')
  }

  return (
    <form className='changePasswordForm authCard' onSubmit={update}>
      <h2 className='accountHeading'>Change Password</h2>
      {error && (
        <p className='authError' role='alert'>
          {error}
        </p>
      )}
      <AuthField
        label='Current password'
        type='password'
        autoComplete='current-password'
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
      />
      <AuthField
        label='New password'
        type='password'
        autoComplete='new-password'
        placeholder='At least 8 characters'
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
      />
      <AuthField
        label='Confirm new password'
        type='password'
        autoComplete='new-password'
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />
      <Button type='submit' className='authSubmit' title={busy ? 'Please wait…' : 'Update Password'} disabled={busy} />
    </form>
  )
}

export default ChangePassword

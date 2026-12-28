import Button from '../Button/Button'
import { AuthCard } from '../AuthForm/AuthForm'
import { useDispatch, useSelector } from 'react-redux'
import OTPInput from 'react-otp-input'
import { toast } from 'react-toastify'
import React, { useState } from 'react'
import {
  resetVerifcationState,
  sendOtpForgotPassword,
  verifyOtpForgotPassword,
} from '../../services/Verification/VerifyAction'
import ResetPassword from '../ResetPassword/ResetPassword'

// Step 2 of "forgot password": enter the 6-digit code sent by email,
// then set a new password. `onDone` returns to the login form.
const OtpForgotPassword = ({ email, onDone }) => {
  const dispatch = useDispatch()
  const [otp, setOtp] = useState('')
  const [showScreen, setShowScreen] = useState('otp')
  const loading = useSelector((state) => state.verify.loading)

  const verifyOTP = async () => {
    if (otp.length !== 6) {
      toast.error('Please enter the 6-digit code')
      return
    }
    const error = await dispatch(verifyOtpForgotPassword(otp, email))
    if (error) {
      toast.error(error.message || 'Incorrect OTP')
    } else {
      setShowScreen('resetPassword')
    }
  }

  const resend = async () => {
    setOtp('')
    const error = await dispatch(sendOtpForgotPassword(email))
    if (error) {
      toast.error(error.message || 'Could not send a new code')
    } else {
      toast.success('A new code has been sent')
    }
  }

  const finish = () => {
    dispatch(resetVerifcationState())
    onDone?.()
  }

  if (showScreen === 'resetPassword') {
    return <ResetPassword email={email} otp={otp} onDone={finish} />
  }

  return (
    <AuthCard
      title='Enter Your Code'
      onSubmit={(event) => {
        event.preventDefault()
        verifyOTP()
      }}
    >
      <p className='authHint'>
        If this email has an account, we have sent it a 6-digit code:
        <br />
        <strong>{email}</strong>
      </p>
      <OTPInput
        value={otp}
        onChange={setOtp}
        numInputs={6}
        inputType='tel'
        shouldAutoFocus
        containerStyle='authOtp'
        renderInput={(props, index) => <input {...props} aria-label={`Digit ${index + 1}`} />}
      />
      <Button type='submit' className='authSubmit' title={loading ? 'Please wait…' : 'Verify'} disabled={loading} />
      <p className='authFooter'>
        Didn&rsquo;t get your code?{' '}
        <button type='button' className='authLink' onClick={resend} disabled={loading}>
          Send a new one
        </button>
      </p>
      <p className='authFooter'>
        <button type='button' className='authLink' onClick={finish}>
          Back to sign in
        </button>
      </p>
    </AuthCard>
  )
}

export default OtpForgotPassword

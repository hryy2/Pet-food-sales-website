import './OtpForgotPassword.css'
import Button from '../Button/Button'
import { useDispatch, useSelector } from 'react-redux'
import OTPInput from 'react-otp-input'
import { toast } from 'react-toastify'
import { useState } from 'react'
import ClipLoader from 'react-spinners/ClipLoader'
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
    <div className='otpPage w-[screen] min-h-[74vh]'>
      <div className='otpCard'>
        <div className='otpHead'>
          <p>Verify with OTP</p>
        </div>
        <p className='sentto'>If an account exists for {email}, a code has been sent to it.</p>
        {loading && <ClipLoader color={'#52ab98'} loading={loading} size={25} />}
        <div className='otp'>
          <OTPInput
            value={otp}
            onChange={setOtp}
            numInputs={6}
            inputType='tel'
            renderSeparator={<span></span>}
            renderInput={(props) => <input {...props} />}
            inputStyle={{
              textAlign: 'center',
              height: '40px',
              border: '1px solid var(--primary)',
              backgroundColor: 'white',
              margin: '0px 15px',
              fontSize: '18px',
              width: '40px',
            }}
          />
        </div>
        <div onClick={verifyOTP} className='LoginButton'>
          <Button title='Verify' widthButton={'270px'} />
        </div>
        <p onClick={resend} className='newMember'>
          Not received your code? <span className='join'>Resend</span>
        </p>
        <p onClick={finish} className='newMember'>
          <span className='join'>Back to sign in</span>
        </p>
      </div>
    </div>
  )
}

export default OtpForgotPassword

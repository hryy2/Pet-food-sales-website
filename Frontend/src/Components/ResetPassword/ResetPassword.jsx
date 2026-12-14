import './ResetPassword.css'
import Button from '../Button/Button'
import { FaEyeSlash, FaEye } from 'react-icons/fa'
import { useState } from 'react'
import { toast } from 'react-toastify'
import { useDispatch, useSelector } from 'react-redux'
import ClipLoader from 'react-spinners/ClipLoader'
import { resetForgottenPassword } from '../../services/Verification/VerifyAction'

const MIN_PASSWORD_LENGTH = 8

// Step 3 of "forgot password": choose a new password using the verified OTP.
const ResetPassword = ({ email, otp, onDone }) => {
  const dispatch = useDispatch()
  const loading = useSelector((state) => state.verify.loading)
  const [hidden, setHidden] = useState(true)
  const [passwords, setPasswords] = useState({ newPassword: '', confirmPassword: '' })

  const handleChange = (e, field) => setPasswords((prev) => ({ ...prev, [field]: e.target.value }))

  const submit = async () => {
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
    <div className='changePassword w-[screen] min-h-[73vh]'>
      <div className='chngPswwrdCard'>
        {loading && (
          <div className='loader'>
            <ClipLoader color={'#52ab98'} loading={loading} size={25} aria-label='Loading Spinner' />
          </div>
        )}
        <div className='cpHead'>
          <p>Reset Password</p>
        </div>
        {[
          ['newPassword', 'New Password'],
          ['confirmPassword', 'Confirm Password'],
        ].map(([field, label]) => (
          <div className='inputContainer' key={field}>
            <p className='label'>{label}</p>
            <div className='inputCp'>
              <input
                onChange={(e) => handleChange(e, field)}
                value={passwords[field]}
                className='outline-none'
                type={hidden ? 'password' : 'text'}
                placeholder={label}
                autoComplete='new-password'
              />
              <span onClick={() => setHidden(!hidden)} className='eye'>
                {hidden ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>
          </div>
        ))}
        <div onClick={submit}>
          <Button title={'Reset Password'} />
        </div>
      </div>
    </div>
  )
}

export default ResetPassword

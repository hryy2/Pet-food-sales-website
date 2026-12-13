import { baseUrl } from '../../utils/baseUrl'
import axios from 'axios'

// Forgot-password flow:
//   1. sendOtpForgotPassword(email)        POST /user/forgot-password-token
//   2. verifyOtpForgotPassword(otp, email) POST /user/verify-otp
//   3. resetForgottenPassword(...)         PUT  /user/reset-password
// Each thunk resolves to undefined on success, or to an error object.

export const verifyOtpFrogotPasswordRqst = () => ({
  type: 'VERIFY_OTP_FORGOT_REQUEST',
})
export const verifyOtpFrogotPasswordSuccess = (verify) => ({
  type: 'VERIFY_OTP_FORGOT_SUCCESS',
  payload: { verify },
})
export const verifyOtpFrogotPasswordFailure = (error) => ({
  type: 'VERIFY_OTP_FORGOT_FAILURE',
  payload: error,
})
export const forgotPasswordRqst = () => ({
  type: 'FORGOT_PASSWORD_REQUEST',
})
export const forgotPasswordSuccess = () => ({
  type: 'FORGOT_PASSWORD_SUCCESS',
})
export const forgotPasswordFailure = (error) => ({
  type: 'FORGOT_PASSWORD_FAILURE',
  payload: error,
})
export const resetPasswordRqst = () => ({
  type: 'RESET_PASSWORD_REQUEST',
})
export const resetPasswordSuccess = () => ({
  type: 'RESET_PASSWORD_SUCCESS',
})
export const resetPasswordFailure = (error) => ({
  type: 'RESET_PASSWORD_FAILURE',
  payload: error,
})
export const resetVerifcationState = () => ({
  type: 'VERIFY_RESET_STATE',
})

const errorFrom = (err) => err.response?.data || { message: 'Network error, please try again' }

export const sendOtpForgotPassword = (email) => async (dispatch) => {
  dispatch(forgotPasswordRqst())
  try {
    await axios.post(`${baseUrl}/user/forgot-password-token`, { email })
    dispatch(forgotPasswordSuccess())
  } catch (err) {
    const error = errorFrom(err)
    dispatch(forgotPasswordFailure(error))
    return error
  }
}

export const verifyOtpForgotPassword = (otp, email) => async (dispatch) => {
  dispatch(verifyOtpFrogotPasswordRqst())
  try {
    const response = await axios.post(`${baseUrl}/user/verify-otp`, { email, otp: String(otp) })
    dispatch(verifyOtpFrogotPasswordSuccess(response.data.message))
  } catch (err) {
    const error = errorFrom(err)
    dispatch(verifyOtpFrogotPasswordFailure(error))
    return error
  }
}

export const resetForgottenPassword = ({ email, otp, password }) => async (dispatch) => {
  dispatch(resetPasswordRqst())
  try {
    await axios.put(`${baseUrl}/user/reset-password`, { email, otp: String(otp), password })
    dispatch(resetPasswordSuccess())
  } catch (err) {
    const error = errorFrom(err)
    dispatch(resetPasswordFailure(error))
    return error
  }
}

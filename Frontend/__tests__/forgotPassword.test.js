import axios from 'axios'
import {
  sendOtpForgotPassword,
  verifyOtpForgotPassword,
  resetForgottenPassword,
} from '../src/services/Verification/VerifyAction'
import { baseUrl } from '../src/utils/baseUrl'

jest.mock('axios')

describe('forgot password actions', () => {
  const dispatch = jest.fn()
  beforeEach(() => {
    jest.resetAllMocks()
  })

  it('requests a code, verifies it as a string and resets the password', async () => {
    axios.post.mockResolvedValue({ data: { message: 'ok' } })
    axios.put.mockResolvedValue({ data: { message: 'ok' } })

    expect(await sendOtpForgotPassword('a@b.co')(dispatch)).toBeUndefined()
    expect(axios.post).toHaveBeenCalledWith(`${baseUrl}/user/forgot-password-token`, { email: 'a@b.co' })

    expect(await verifyOtpForgotPassword(123456, 'a@b.co')(dispatch)).toBeUndefined()
    expect(axios.post).toHaveBeenLastCalledWith(`${baseUrl}/user/verify-otp`, { email: 'a@b.co', otp: '123456' })

    expect(
      await resetForgottenPassword({ email: 'a@b.co', otp: '123456', password: 'NewPass123' })(dispatch)
    ).toBeUndefined()
    expect(axios.put).toHaveBeenCalledWith(`${baseUrl}/user/reset-password`, {
      email: 'a@b.co',
      otp: '123456',
      password: 'NewPass123',
    })
  })

  it('returns the server error so the UI can show it', async () => {
    axios.post.mockRejectedValue({ response: { data: { message: 'Invalid or expired OTP' } } })
    const error = await verifyOtpForgotPassword('000000', 'a@b.co')(dispatch)
    expect(error).toEqual({ message: 'Invalid or expired OTP' })
    expect(dispatch).toHaveBeenLastCalledWith({
      type: 'VERIFY_OTP_FORGOT_FAILURE',
      payload: { message: 'Invalid or expired OTP' },
    })
  })

  it('handles network errors without a response', async () => {
    axios.post.mockRejectedValue(new Error('Network Error'))
    const error = await sendOtpForgotPassword('a@b.co')(dispatch)
    expect(error.message).toMatch(/network/i)
  })
})

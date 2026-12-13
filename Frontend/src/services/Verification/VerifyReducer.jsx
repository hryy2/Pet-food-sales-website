const initialState = {
  loading: false,
  error: null,
  isSuccess: false,
  isVerified: false,
}

const verifyReducer = (state = initialState, action) => {
  switch (action.type) {
    case 'FORGOT_PASSWORD_REQUEST':
    case 'VERIFY_OTP_FORGOT_REQUEST':
    case 'RESET_PASSWORD_REQUEST':
      return { ...state, loading: true, error: null }
    case 'FORGOT_PASSWORD_SUCCESS':
      return { ...state, loading: false, error: null }
    case 'VERIFY_OTP_FORGOT_SUCCESS':
      return { ...state, loading: false, error: null, isVerified: true }
    case 'RESET_PASSWORD_SUCCESS':
      return { ...state, loading: false, error: null, isSuccess: true }
    case 'FORGOT_PASSWORD_FAILURE':
    case 'VERIFY_OTP_FORGOT_FAILURE':
    case 'RESET_PASSWORD_FAILURE':
      return { ...state, loading: false, error: action.payload }
    case 'VERIFY_RESET_STATE':
      return initialState
    default:
      return state
  }
}

export default verifyReducer

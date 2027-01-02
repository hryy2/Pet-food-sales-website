import { baseUrl } from '../../utils/baseUrl'
import axios from 'axios'
import { Config } from '../../utils/AxiosConfig'
import { errorFrom } from '../../utils/apiError'
export const getWishlistRqst = () => ({
  type: 'GET_WISHLIST_REQUEST',
})
export const getWishlistSuccess = (wishlist) => ({
  type: 'GET_WISHLIST_SUCCESS',
  payload: { wishlist },
})
export const getWishlistFailure = (error) => ({
  type: 'GET_WISHLIST_FAILURE',
  payload: error,
})
export const resetWishlistState = () => ({
  type: 'WISHLIST_RESET_STATE',
})

export const getWishlist = () => async (dispatch) => {
  dispatch(getWishlistRqst())
  try {
    const response = await axios.get(`${baseUrl}/user/wishlist`, Config())
    if (response) {
      dispatch(getWishlistSuccess(response.data))
      setTimeout(() => {
        dispatch(resetWishlistState())
      }, 1000)
    }
  } catch (err) {
    dispatch(getWishlistFailure(errorFrom(err)))
    return errorFrom(err)
  }
}

import { baseUrl } from '../../utils/baseUrl'
import axios from 'axios'
import { Config } from '../../utils/AxiosConfig'
import { errorFrom } from '../../utils/apiError'
export const getProductRqst = () => ({
  type: 'GET_PRODUCT_REQUEST',
})
export const getProductSuccess = (product) => ({
  type: 'GET_PRODUCT_SUCCESS',
  payload: { product },
})
export const getProductFailure = (error) => ({
  type: 'GET_PRODUCT_FAILURE',
  payload: error,
})
export const getProductByIdRqst = () => ({
  type: 'GET_PRODUCT_BY_ID_REQUEST',
})
export const getProductByIdSuccess = (product) => ({
  type: 'GET_PRODUCT_BY_ID_SUCCESS',
  payload: { product },
})
export const getProductByIdFailure = (error) => ({
  type: 'GET_PRODUCT_BY_ID_FAILURE',
  payload: error,
})
export const addProductInWishlistRqst = () => ({
  type: 'ADD_PRODUCT_IN_WISHLIST_REQUEST',
})
export const addProductInWishlistSuccess = (product) => ({
  type: 'ADD_PRODUCT_IN_WISHLIST_SUCCESS',
})
export const addProductInWishlistFailure = (error) => ({
  type: 'ADD_PRODUCT_IN_WISHLIST_FAILURE',
  payload: error,
})
export const resetProductState = () => ({
  type: 'PRODUCT_RESET_STATE',
})

// Only the answer to the newest request may update the list: a slow response
// for the previous filter must not replace the current one.
let latestProductRequest = 0

export const getProduct = (filter) => async (dispatch) => {
  const filterParam = filter ? `?${filter}` : ''
  latestProductRequest += 1
  const request = latestProductRequest
  dispatch(getProductRqst())
  try {
    const response = await axios.get(`${baseUrl}/product${filterParam}`, Config())
    if (response && request === latestProductRequest) {
      dispatch(getProductSuccess(response.data))
      setTimeout(() => {
        dispatch(resetProductState())
      }, 1000)
    }
  } catch (err) {
    if (request !== latestProductRequest) return
    dispatch(getProductFailure(errorFrom(err)))
    return errorFrom(err)
  }
}
export const getProductById = (id) => async (dispatch) => {
  dispatch(getProductByIdRqst())
  try {
    const response = await axios.get(`${baseUrl}/product/id/${id}`, Config())
    dispatch(getProductByIdSuccess(response.data))
    setTimeout(() => {
      dispatch(resetProductState())
    }, 1000)
  } catch (err) {
    const error = errorFrom(err)
    dispatch(getProductByIdFailure(error))
    // 400 (malformed id) and 404 mean there is no such product; anything else may work on a retry.
    return { ...error, notFound: [400, 404].includes(err.response?.status) }
  }
}

export const addProductInWishlist = (prodId) => async (dispatch) => {
  dispatch(addProductInWishlistRqst())
  try {
    const response = await axios.put(`${baseUrl}/product/wishlist/`, { prodId }, Config())
    if (response) {
      dispatch(addProductInWishlistSuccess(response.data))
      setTimeout(() => {
        dispatch(resetProductState())
      }, 1000)
    }
  } catch (err) {
  
    dispatch(addProductInWishlistFailure(errorFrom(err)))
    return errorFrom(err)
  }
}

import { baseUrl } from '../../utils/baseUrl'
import axios from 'axios'
import { errorFrom } from '../../utils/apiError'
export const getCategoryRqst = () => ({
  type: 'GET_CATEGORY_REQUEST',
})
export const getCategorySuccess = (category) => ({
  type: 'GET_CATEGORY_SUCCESS',
  payload: { category },
})
export const getCategoryFailure = (error) => ({
  type: 'GET_CATEGORY_FAILURE',
  payload: error,
})
export const getAllCategoryRqst = () => ({
  type: 'GET_ALL_CATEGORY_REQUEST',
})
export const getAllCategorySuccess = (allCategory) => ({
  type: 'GET_ALL_CATEGORY_SUCCESS',
  payload: { allCategory },
})
export const getAllCategoryFailure = (error) => ({
  type: 'GET_ALL_CATEGORY_FAILURE',
  payload: error,
})
export const resetCategoryState = () => ({
  type: 'CATEGORY_RESET_STATE',
})

export const getCategory = (filter) => async (dispatch) => {
  if (!filter) {
    dispatch(getCategorySuccess([]))
  } else {
    dispatch(getCategoryRqst())
    try {
      const response = await axios.get(`${baseUrl}/productCategory?category=${encodeURIComponent(filter)}`)
      if (response) {
        dispatch(getCategorySuccess(response.data))
        setTimeout(() => {
          dispatch(resetCategoryState())
        }, 1000)
      }
    } catch (err) {
      dispatch(getCategoryFailure(errorFrom(err)))
      return errorFrom(err)
    }
  }
}
export const getAllCategory = () => async (dispatch) => {
  dispatch(getAllCategoryRqst())
  try {
    const response = await axios.get(`${baseUrl}/productCategory`)
    if (response) {
      dispatch(getAllCategorySuccess(response.data))
      setTimeout(() => {
        dispatch(resetCategoryState())
      }, 1000)
    }
  } catch (err) {
    dispatch(getAllCategoryFailure(errorFrom(err)))
    return errorFrom(err)
  }
}

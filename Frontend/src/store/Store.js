import { createStore, combineReducers, applyMiddleware } from 'redux'
import { thunk } from 'redux-thunk'
import authReducer from '../services/Authentication/authReducers'
import productReducer from '../services/Products/ProductReducer'
import wishlistReducer from '../services/Wishlist/WishlistReducers'
import cartReducer from '../services/Cart/CartReducer'
import manageAddressReducer from '../services/Manage-Address/Manage-AddressReducer'
import orderReducer from '../services/Order/OrderReducer'
import ratingReducer from '../services/Rating/RatingReducer'
import verifyReducer from '../services/Verification/VerifyReducer'
// Logout action creator
export const logout = () => ({
  type: 'LOGOUT',
})

const appReducer = combineReducers({
  auth: authReducer,
  product: productReducer,
  wishlist: wishlistReducer,
  cart: cartReducer,
  Address: manageAddressReducer,
  order: orderReducer,
  rating: ratingReducer,
  verify: verifyReducer,
})
const rootReducer = (state, action) => {
  if (action.type === 'LOGOUT') {
    state = undefined
  }

  return appReducer(state, action)
}

const store = createStore(rootReducer, applyMiddleware(thunk))

export default store

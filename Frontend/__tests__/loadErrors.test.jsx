import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Provider } from 'react-redux'
import axios from 'axios'
import React from 'react'
import '@testing-library/jest-dom'
import Cookies from 'js-cookie'
import store, { logout } from '../src/store/Store'
import Cart from '../src/Components/Cart/Cart'
import Checkout from '../src/Components/Checkout/Checkout'
import OrderDetail from '../src/Components/OrderDetail/OrderDetail'
import ProductDetail from '../src/Components/ProductDetail/ProductDetail'
import Wishlist from '../src/Components/Wishlist/Wishlist'

jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() }))

const renderAt = (path) =>
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path='/cart' element={<Cart />} />
          <Route path='/checkout' element={<Checkout />} />
          <Route path='/order-detail/:id' element={<OrderDetail />} />
          <Route path='/productdetail/:id' element={<ProductDetail />} />
          <Route path='/wishlist' element={<Wishlist />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  )

beforeEach(() => {
  store.dispatch(logout())
  axios.get.mockReset()
  axios.put.mockReset()
  Cookies.get = jest.fn(() => 'token')
})

describe('when the API cannot be reached', () => {
  it.each([
    ['/checkout', /couldn’t load your checkout/, /cart is empty/],
    ['/order-detail/o1', /couldn’t load this order/, /couldn’t find/],
    ['/productdetail/p1', /couldn’t load this product/, /could not be found/],
    ['/wishlist', /couldn’t load your wishlist/, /wishlist is empty/],
  ])('%s says so instead of showing an empty result', async (path, shown, hidden) => {
    axios.get.mockRejectedValue(new Error('offline'))
    renderAt(path)
    expect(await screen.findByText(shown)).toBeInTheDocument()
    expect(screen.queryByText(hidden)).not.toBeInTheDocument()
  })
})

it('a product that does not exist is still "not found"', async () => {
  axios.get.mockRejectedValue({ response: { status: 404, data: { message: 'Product not found' } } })
  renderAt('/productdetail/p1')
  expect(await screen.findByText(/could not be found/)).toBeInTheDocument()
})

it('a double click on "Move to Wishlist" toggles the wishlist only once', async () => {
  const product = { _id: 'p1', title: 'Salmon', price: 10, discount: 0, quantity: 5, images: [] }
  axios.get.mockImplementation((url) =>
    Promise.resolve({
      data: url.endsWith('/user/cart')
        ? { products: [{ _id: 'line1', quantity: 1, size: '1kg', color: 'Red-#f00', productId: product }], totalPrice: 10 }
        : { wishlist: [] },
    })
  )
  axios.put.mockResolvedValue({ data: {} })
  axios.delete.mockResolvedValue({ data: {} })
  renderAt('/cart')
  const button = await screen.findByRole('button', { name: /Move to Wishlist/ })
  fireEvent.click(button)
  fireEvent.click(button)
  await waitFor(() => expect(button).toBeEnabled())
  expect(axios.put).toHaveBeenCalledTimes(1)
  expect(axios.delete).toHaveBeenCalledTimes(1)
})

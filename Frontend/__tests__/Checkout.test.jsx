import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Provider } from 'react-redux'
import axios from 'axios'
import store from '../src/store/Store'
import Checkout from '../src/Components/Checkout/Checkout'
import Cart from '../src/Components/Cart/Cart'
import React from 'react'
import '@testing-library/jest-dom'
import Cookies from 'js-cookie'

jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }))

const line = (over) => ({
  _id: 'line1',
  quantity: 2,
  size: '1.5kg',
  color: 'Original-#c8a165',
  productId: {
    _id: 'p1',
    title: 'Purrfield Salmon & Rice Dry Food for Adult Cats',
    brand: 'Purrfield',
    price: 10,
    discount: 0,
    quantity: 5,
    images: [],
    ...over,
  },
})

const serve = ({ address = [], item = line() }) =>
  axios.get.mockImplementation((url) =>
    Promise.resolve({
      data: url.endsWith('/user/cart')
        ? { products: [item], totalPrice: 20 }
        : { _id: 'u1', firstName: 'Mia', address },
    })
  )

const renderAt = (path) =>
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path='/checkout' element={<Checkout />} />
          <Route path='/cart' element={<Cart />} />
          <Route path='/order-success' element={<p>success page</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  )

beforeEach(() => {
  axios.post.mockReset()
  Cookies.get = jest.fn(() => 'token')
})

describe('Checkout', () => {
  it('asks a customer without an address for one before ordering', async () => {
    serve({})
    renderAt('/checkout')
    expect(await screen.findByLabelText('Street address')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Place Order' })).toBeDisabled()
  })

  it('places a single order when the button is clicked twice', async () => {
    serve({ address: [{ _id: 'a1', name: 'Mia', address: '12 Cuba Street' }] })
    axios.post.mockResolvedValue({ data: {} })
    renderAt('/checkout')
    const button = await screen.findByRole('button', { name: 'Place Order' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(await screen.findByText('success page')).toBeInTheDocument()
    expect(axios.post).toHaveBeenCalledTimes(1)
    expect(axios.post.mock.calls[0][1]).toEqual({ COD: true, address: 'a1' })
  })
})

describe('Cart', () => {
  it('shows the full title and no discount for a full-price product', async () => {
    serve({})
    renderAt('/cart')
    expect(
      await screen.findByText('Purrfield Salmon & Rice Dry Food for Adult Cats')
    ).toBeInTheDocument()
    expect(screen.queryByText(/% off/)).not.toBeInTheDocument()
  })

  it('shows the old price for a discounted product', async () => {
    serve({ item: line({ discount: 10 }) })
    renderAt('/cart')
    await waitFor(() => expect(screen.getByText('10% off')).toBeInTheDocument())
    expect(screen.getByText('NZ$18.00')).toBeInTheDocument()
  })
})

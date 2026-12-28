import { render, screen, fireEvent } from '@testing-library/react'
import { Provider } from 'react-redux'
import React from 'react'
import '@testing-library/jest-dom'
import store from '../src/store/Store'
import App from '../src/App'

jest.mock('axios', () => ({ get: jest.fn(() => Promise.resolve({ data: [] })) }))
jest.mock('react-lottie', () => () => null)
jest.mock('swiper/react', () => ({
  Swiper: ({ children }) => <div>{children}</div>,
  SwiperSlide: ({ children }) => <div>{children}</div>,
}))

beforeEach(() => {
  window.scrollTo = jest.fn()
})

describe('App shell', () => {
  it('shows a 404 page with the header and a way home', () => {
    window.history.pushState({}, '', '/no-such-page')
    render(
      <Provider store={store}>
        <App />
      </Provider>
    )
    expect(screen.getByText('Page not found')).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/search for products/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to home' }))
    expect(window.location.pathname).toBe('/')
  })

  it('starts a newly opened page at the top', () => {
    window.history.pushState({}, '', '/no-such-page')
    render(
      <Provider store={store}>
        <App />
      </Provider>
    )
    expect(window.scrollTo).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Back to home' }))
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })
})

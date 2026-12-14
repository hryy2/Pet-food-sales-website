import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import App from './App'
import store from './store/Store'
import React from 'react'

// Mock Lottie component to prevent errors during testing
jest.mock('react-lottie', () => () => <div>Mocked Lottie Component</div>)
// Swiper's ESM modules are mapped to stubs in jest.config.js; render slides as plain divs.
jest.mock('swiper/react', () => ({
  Swiper: ({ children }) => <div>{children}</div>,
  SwiperSlide: ({ children }) => <div>{children}</div>,
}))

test('renders the app shell with the Lovepet header', () => {
  render(
    <Provider store={store}>
      <App />
    </Provider>
  )
  expect(screen.getAllByText(/Lovepet/i).length).toBeGreaterThan(0)
})

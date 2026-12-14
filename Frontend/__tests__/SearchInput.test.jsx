import { render, screen, fireEvent } from '@testing-library/react'
import Header from '../src/Layouts/Header/Header'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import store from '../src/store/Store'
import React from 'react'

test('user can type in search box', () => {
  render(
    <Provider store={store}>
      <BrowserRouter>
        <Header searchResults={[]} setSearchResults={jest.fn()} />
      </BrowserRouter>
    </Provider>
  )
  const input = screen.getByPlaceholderText(/search for products/i)
  fireEvent.change(input, { target: { value: 'cat' } })
  expect(input.value).toBe('cat')
})

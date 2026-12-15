import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Provider } from 'react-redux'
import store from '../src/store/Store'
import Store from '../src/Pages/Store/Store'
import React from 'react'
import '@testing-library/jest-dom'

jest.mock('axios', () => ({
  get: jest.fn(() => Promise.resolve({ data: { success: true, data: { product: [], totalPages: 1 } } })),
}))

const LocationProbe = () => {
  const location = useLocation()
  return <div data-testid='search'>{location.search}</div>
}

const renderStore = (url) =>
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route
            path='/store'
            element={
              <>
                <Store />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </Provider>
  )

const params = () => new URLSearchParams(screen.getByTestId('search').textContent)

describe('Store page category filter', () => {
  it('keeps the category when another filter changes', () => {
    renderStore('/store?category=Dog%20Food')
    expect(screen.getByText('Dog Food')).toBeInTheDocument()

    fireEvent.change(screen.getByDisplayValue('All Ratings'), { target: { value: '4' } })
    expect(params().get('category')).toBe('Dog Food')
    expect(params().get('totalRatings[gte]')).toBe('4')

    fireEvent.change(screen.getByDisplayValue('All'), { target: { value: 'price' } })
    expect(params().get('category')).toBe('Dog Food')
    expect(params().get('sort')).toBe('price')
  })

  it('clears the category with its close button', () => {
    renderStore('/store?category=Cat%20Toy&sort=price')
    fireEvent.click(screen.getByRole('button', { name: /clear category cat toy/i }))
    expect(params().get('category')).toBeNull()
    expect(params().get('sort')).toBe('price')
  })
})

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Provider } from 'react-redux'
import store from '../src/store/Store'
import Store from '../src/Pages/Store/Store'
import React from 'react'
import axios from 'axios'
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
    expect(screen.getByRole('heading', { name: 'Dog Food' })).toBeInTheDocument()

    fireEvent.change(screen.getByDisplayValue('All ratings'), { target: { value: '4' } })
    expect(params().get('category')).toBe('Dog Food')
    expect(params().get('totalRatings[gte]')).toBe('4')

    fireEvent.change(screen.getByDisplayValue('Newest'), { target: { value: 'price' } })
    expect(params().get('category')).toBe('Dog Food')
    expect(params().get('sort')).toBe('price')
  })

  it('clears the category with "All categories"', () => {
    renderStore('/store?category=Cat%20Toy&sort=price')
    fireEvent.change(screen.getByDisplayValue('Cat Toy'), { target: { value: '' } })
    expect(params().get('category')).toBeNull()
    expect(params().get('sort')).toBe('price')
  })
})

describe('Store page results', () => {
  it('goes back to page 1 when a filter changes', () => {
    renderStore('/store?page=3')
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Cat Food' } })
    expect(params().get('page')).toBeNull()
    expect(params().get('category')).toBe('Cat Food')
  })

  it('shows the pages and moves between them', async () => {
    const page = (n) => ({
      data: {
        data: { product: [{ _id: `p${n}`, title: `Product ${n}`, price: 5, discount: 0 }], totalPages: 3, totalProducts: 24 },
      },
    })
    window.scrollTo = jest.fn()
    axios.get.mockResolvedValueOnce(page(1)).mockResolvedValueOnce(page(2))
    renderStore('/store')
    expect(await screen.findByText('Product 1')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }))
    expect(await screen.findByText('Product 2')).toBeInTheDocument()
    expect(params().get('page')).toBe('2')
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
  })

  it('tells an empty result apart from a failed request', async () => {
    renderStore('/store?search=zzz')
    expect(await screen.findByText(/no products match your search/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /show all products/i }))
    expect(params().get('search')).toBeNull()

    axios.get.mockRejectedValueOnce(new Error('offline'))
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Cat Food' } })
    await waitFor(() => expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument())
  })
})

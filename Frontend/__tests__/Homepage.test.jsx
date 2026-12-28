import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import axios from 'axios'
import React from 'react'
import '@testing-library/jest-dom'
import Homepage from '../src/Pages/Homepage/Homepage'

jest.mock('axios', () => ({ get: jest.fn() }))
jest.mock('swiper/react', () => ({
  Swiper: ({ children }) => <div>{children}</div>,
  SwiperSlide: ({ children }) => <div>{children}</div>,
}))

const product = (overrides) => ({
  _id: overrides.title,
  brand: 'Barkwell',
  price: 20,
  discount: 10,
  images: [{ url: '/images/products/x.webp' }],
  ...overrides,
})

const renderHomepage = () =>
  render(
    <MemoryRouter>
      <Homepage />
    </MemoryRouter>
  )

describe('Homepage', () => {
  beforeEach(() => axios.get.mockReset())

  it('asks for discounted products only and never lists one without a discount', async () => {
    axios.get.mockResolvedValue({
      data: {
        data: { product: [product({ title: 'Chew Toy' }), product({ title: 'Full Price', discount: 0 })] },
      },
    })
    renderHomepage()

    expect(await screen.findByText('Chew Toy')).toBeInTheDocument()
    expect(screen.queryByText('Full Price')).not.toBeInTheDocument()
    expect(axios.get.mock.calls[0][1].params).toMatchObject({ 'discount[gte]': 1 })
  })

  it('offers a retry when the deals cannot be loaded', async () => {
    axios.get.mockRejectedValueOnce(new Error('offline'))
    axios.get.mockResolvedValueOnce({ data: { data: { product: [product({ title: 'Chew Toy' })] } } })
    renderHomepage()

    fireEvent.click(await screen.findByRole('button', { name: /try again/i }))
    await waitFor(() => expect(screen.getByText('Chew Toy')).toBeInTheDocument())
  })

  it('links the category buttons and banners to the filtered store page', () => {
    axios.get.mockReturnValue(new Promise(() => {}))
    renderHomepage()
    expect(screen.getByRole('link', { name: 'Dog Food' })).toHaveAttribute('href', '/store?category=Dog%20Food')
    expect(screen.getByRole('link', { name: /shop cat toys/i })).toHaveAttribute('href', '/store?category=Cat%20Toy')
    expect(document.body.textContent).not.toMatch(/lorem|black friday|2025/i)
  })
})

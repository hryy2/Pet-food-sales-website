import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import React from 'react'
import '@testing-library/jest-dom'
import ProductCard from '../src/Components/ProductCard/ProductCard'

const product = {
  _id: 'p1',
  title: 'Purrfield Freeze-Dried Chicken Treats',
  brand: 'Purrfield',
  price: 12.99,
  discount: 0,
  totalRatings: 0,
  images: [{ url: '/images/products/x.webp' }],
}

const renderCard = (overrides) =>
  render(
    <MemoryRouter>
      <ProductCard data={{ ...product, ...overrides }} />
    </MemoryRouter>
  )

describe('ProductCard', () => {
  it('shows the whole title and links to the product', () => {
    renderCard()
    expect(screen.getByText(product.title)).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/productdetail/p1')
  })

  it('shows one price and no "% off" without a discount', () => {
    renderCard()
    expect(screen.getAllByText(/NZ\$/)).toHaveLength(1)
    expect(screen.queryByText(/% off/)).not.toBeInTheDocument()
  })

  it('shows the old price and the discount for a deal', () => {
    renderCard({ price: 20, discount: 10 })
    expect(screen.getByText('NZ$18.00')).toBeInTheDocument()
    expect(screen.getByText('NZ$20.00')).toBeInTheDocument()
    expect(screen.getByText('10% off')).toBeInTheDocument()
  })

  it('replaces a picture that cannot be loaded', () => {
    const { container } = renderCard({ images: [{ url: 'https://example.com/gone.jpg' }] })
    const image = container.querySelector('img')
    fireEvent.error(image)
    expect(image).toHaveAttribute('src', '/images/illustrations/product-placeholder.webp')
  })
})

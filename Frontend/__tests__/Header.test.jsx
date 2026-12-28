import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Header from '../src/Layouts/Header/Header.jsx'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import store from '../src/store/Store'
import React from 'react'
import '@testing-library/jest-dom'

const renderHeader = () =>
  render(
    <Provider store={store}>
      <BrowserRouter>
        <Header />
      </BrowserRouter>
    </Provider>
  )

describe('Header component', () => {
  it('should render logo and search input', () => {
    renderHeader()

    expect(screen.getByText(/Lovepet/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/Search for products/i)).toBeInTheDocument()
  })

  it('opens and closes the mobile menu with the menu button', () => {
    renderHeader()

    const menu = document.getElementById('mobile-nav')
    const button = screen.getByRole('button', { name: /open menu/i })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(menu).toHaveClass('invisible', 'pointer-events-none')
    expect(within(menu).queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()

    userEvent.click(button)

    const closeButton = screen.getByRole('button', { name: /close menu/i })
    expect(closeButton).toHaveAttribute('aria-expanded', 'true')
    expect(menu).toHaveClass('visible')
    expect(menu).not.toHaveClass('invisible')
    expect(menu).not.toHaveClass('pointer-events-none')
    expect(within(menu).getByRole('link', { name: 'Store' })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Login' })).toBeInTheDocument()

    // 点击菜单内的链接后菜单关闭
    userEvent.click(within(menu).getByRole('link', { name: 'Store' }))
    expect(screen.getByRole('button', { name: /open menu/i })).toHaveAttribute('aria-expanded', 'false')
    expect(menu).toHaveClass('invisible')
  })

  describe('search', () => {
    const originalFetch = global.fetch
    const answer = (status, body) => {
      global.fetch = jest.fn().mockResolvedValue({ ok: status === 200, status, json: async () => body })
    }
    afterEach(() => {
      global.fetch = originalFetch
      window.history.pushState({}, '', '/')
    })

    it('says so when nothing matches, after a single request', async () => {
      answer(404, { message: 'No products found' })
      renderHeader()
      userEvent.type(screen.getByPlaceholderText(/Search for products/i), 'zzz')
      expect(await screen.findByText(/No products found for/)).toBeInTheDocument()
      expect(global.fetch).toHaveBeenCalledTimes(1)
    })

    it('links suggestions to the product and clears the box after choosing one', async () => {
      answer(200, { data: [{ _id: 'abc', title: 'Chicken Kibble' }] })
      renderHeader()
      const input = screen.getByPlaceholderText(/Search for products/i)
      userEvent.type(input, 'chicken')
      userEvent.click(await screen.findByRole('link', { name: 'Chicken Kibble' }))
      expect(window.location.pathname).toBe('/productdetail/abc')
      await waitFor(() => expect(input).toHaveValue(''))
    })

    it('opens the store results on Enter', () => {
      answer(200, { data: [] })
      renderHeader()
      userEvent.type(screen.getByPlaceholderText(/Search for products/i), 'dog food{enter}')
      expect(window.location.pathname + window.location.search).toBe('/store?search=dog%20food')
    })
  })
})

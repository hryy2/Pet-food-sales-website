import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Header from '../src/Layouts/Header/Header.jsx'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import store from '../src/store/Store'
import React from 'react'
import '@testing-library/jest-dom'

const renderHeader = (setSearchResults = jest.fn()) =>
  render(
    <Provider store={store}>
      <BrowserRouter>
        <Header searchResults={[]} setSearchResults={setSearchResults} />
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

  it('passes an empty array when the search finds nothing (404)', async () => {
    const originalFetch = global.fetch
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ message: 'No products found' }),
    })
    const setSearchResults = jest.fn()
    try {
      renderHeader(setSearchResults)
      userEvent.type(screen.getByPlaceholderText(/Search for products/i), 'zzz')
      await waitFor(() => expect(global.fetch).toHaveBeenCalled())
      await waitFor(() => expect(setSearchResults).toHaveBeenLastCalledWith([]))
      // 每次输入只发一次请求（以前 onChange 和 effect 各发一次）
      expect(global.fetch).toHaveBeenCalledTimes(1)
      expect(setSearchResults).not.toHaveBeenCalledWith(undefined)
    } finally {
      global.fetch = originalFetch
    }
  })
})

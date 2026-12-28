import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Provider } from 'react-redux'
import axios from 'axios'
import Cookies from 'js-cookie'
import React from 'react'
import '@testing-library/jest-dom'
import store from '../src/store/Store'
import Login from '../src/Components/Login/Login'
import SignUp from '../src/Components/SignUp/SignUp'
import PrivateLayout from '../src/Layouts/PrivateLayout/PrivateLayout'

jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }))

const Page = () => {
  const { pathname, search } = useLocation()
  return <p>{`at ${pathname}${search}`}</p>
}

const renderAt = (path) =>
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path='/' element={<Page />} />
          <Route path='/login' element={<Login />} />
          <Route path='/signup' element={<SignUp />} />
          <Route element={<PrivateLayout />}>
            <Route path='/userprofile' element={<Page />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>
  )

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(() => {
  axios.post.mockReset()
  Cookies.get = jest.fn(() => undefined)
  Cookies.set = jest.fn(() => {
    Cookies.get.mockReturnValue('token')
  })
})

describe('Login', () => {
  it('returns to the private page that asked for a login', async () => {
    axios.post.mockResolvedValue({ data: { token: { token: 'token' } } })
    renderAt('/userprofile?tab=My%20Orders')
    type('Email', 'mia@example.com')
    type('Password', 'Password123!')
    fireEvent.submit(screen.getByLabelText('Email'))
    expect(await screen.findByText('at /userprofile?tab=My%20Orders')).toBeInTheDocument()
  })

  it('shows what the server said, and keeps showing it', async () => {
    axios.post.mockRejectedValue({ response: { data: { error: 'This account has been blocked' } } })
    renderAt('/login')
    type('Email', 'mia@example.com')
    type('Password', 'Password123!')
    fireEvent.submit(screen.getByLabelText('Email'))
    expect(await screen.findByRole('alert')).toHaveTextContent('This account has been blocked')
    await new Promise((resolve) => setTimeout(resolve, 1100))
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})

describe('SignUp', () => {
  it('checks the form before calling the server, then fills in the email on the login page', async () => {
    axios.post.mockResolvedValue({ data: {} })
    renderAt('/signup')
    type('First name', 'Mia')
    type('Last name', 'Walker')
    type('Email', 'mia@example.com')
    type('Phone', '021 123 4567')
    type('Password', 'short')
    fireEvent.submit(screen.getByLabelText('Email'))
    expect(screen.getByRole('alert')).toHaveTextContent('at least 8 characters')
    expect(axios.post).not.toHaveBeenCalled()

    type('Password', 'Password123!')
    fireEvent.submit(screen.getByLabelText('Email'))
    expect(await screen.findByText('Sign In to Your Account')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('mia@example.com')
  })
})

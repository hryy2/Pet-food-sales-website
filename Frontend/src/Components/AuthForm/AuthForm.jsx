import './AuthForm.css'
import React, { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { FaEye, FaEyeSlash } from 'react-icons/fa'
import logo from '../../assets/images/logo.png'

// The card shared by login, sign up and the password-reset steps.
export const AuthCard = ({ title, error, children, onSubmit }) => (
  <div className='authPage'>
    <Link to='/' className='authBrand' aria-label='Lovepet home'>
      <img src={logo} alt='' />
      Lovepet
    </Link>
    <form className='authCard' onSubmit={onSubmit}>
      <h1 className='authTitle'>{title}</h1>
      {error && (
        <p className='authError' role='alert'>
          {error}
        </p>
      )}
      {children}
    </form>
  </div>
)

// A labelled input; password fields get a show/hide button.
export const AuthField = ({ label, icon, type = 'text', ...input }) => {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  return (
    <div className='authField'>
      <label htmlFor={id}>{label}</label>
      <div className='authInput'>
        {icon}
        <input id={id} type={isPassword && visible ? 'text' : type} {...input} />
        {isPassword && (
          <button
            type='button'
            className='authEye'
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <FaEye /> : <FaEyeSlash />}
          </button>
        )}
      </div>
    </div>
  )
}

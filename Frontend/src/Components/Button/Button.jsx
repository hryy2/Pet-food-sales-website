import React from 'react'
import { useNavigate } from 'react-router-dom'

const Button = ({ title, onClick, widthButton = '100%', type = 'button', disabled = false, navigation, className = '' }) => {
  const navigate = useNavigate()

  // 如果传入了 navigation 属性，点击按钮时执行跳转
  const handleClick = () => {
    if (navigation) {
      navigate(navigation)
    }
    if (onClick) {
      onClick()
    }
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={`
        bg-primary hover:bg-primary-dark text-white font-semibold py-2 px-4
        rounded-xl shadow-md transition duration-300 ease-in-out
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
      style={{ width: widthButton }}
    >
      {title}
    </button>
  )
}

export default Button

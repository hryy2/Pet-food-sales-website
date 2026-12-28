import React from 'react'
import './OrderSuccessfull.css'
import { Link } from 'react-router-dom'
import successfully from '../../assets/images/Successfully Done.gif'
import Button from '../Button/Button'

function OrderSuccessfull() {
  return (
    <div className='orderSuccess'>
      <div className='successBox'>
        <img className='orderSuccessImg' src={successfully} alt='' />
        <h1 className='orderSuccessText'>Order placed!</h1>
        <p className='orderThankText'>
          Thank you for your order. You can follow it under My Orders.
        </p>
        <Button title='View my orders' navigation='/userprofile?tab=My Orders' />
        <Link to='/store' className='orderSuccessLink'>
          Continue Shopping
        </Link>
      </div>
    </div>
  )
}

export default OrderSuccessfull

import React from 'react'
import Button from '../Button/Button'
import './NotFound.css'

const NotFound = () => (
  <div className='notFound'>
    <img className='notFoundArt' src='/images/icons/not-found.svg' alt='' />
    <h1>Page not found</h1>
    <p>Sorry, we couldn&rsquo;t find the page you were looking for.</p>
    <Button widthButton='200px' navigation='/' title='Back to home' />
  </div>
)

export default NotFound

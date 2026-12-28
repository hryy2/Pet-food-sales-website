import React from 'react'
import Lottie from 'react-lottie'
import animationData from '../../assets/images/Animation - 1709476015628.json'
import Button from '../Button/Button'
import './NotFound.css'

const options = {
  loop: true,
  autoplay: true,
  animationData,
  rendererSettings: { preserveAspectRatio: 'xMidYMid slice' },
}

const NotFound = () => (
  <div className='notFound'>
    <div className='notFoundArt' aria-hidden='true'>
      <Lottie options={options} width='100%' height='100%' isClickToPauseDisabled />
    </div>
    <h1>Page not found</h1>
    <p>Sorry, we couldn&rsquo;t find the page you were looking for.</p>
    <Button widthButton='200px' navigation='/' title='Back to home' />
  </div>
)

export default NotFound

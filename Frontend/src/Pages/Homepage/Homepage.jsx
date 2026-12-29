import React, { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import 'swiper/css'
import 'swiper/css/navigation'
import { Pagination, Navigation, Autoplay } from 'swiper/modules'
import ProductCard from '../../Components/ProductCard/ProductCard'
import { baseUrl } from '../../utils/baseUrl'
import './Homepage.css'

const storeLink = (category) => `/store?category=${encodeURIComponent(category)}`

// The artwork has no text in it (see Backend/scripts/generate-site-images.js),
// so the headline stays readable at every screen size.
const slides = [
  {
    art: 'dog-food',
    title: 'Good food for good dogs',
    text: 'Kibble, wet food and training treats for puppies, adults and seniors.',
    action: 'Shop dog food',
    category: 'Dog Food',
  },
  {
    art: 'cat-food',
    title: 'Dinner for picky cats',
    text: 'Dry food, mousse and freeze-dried treats, from kitten to adult.',
    action: 'Shop cat food',
    category: 'Cat Food',
  },
  {
    art: 'dog-toy',
    title: 'Tug, chew, fetch, repeat',
    text: 'Tough toys and puzzles that keep busy dogs entertained.',
    action: 'Shop dog toys',
    category: 'Dog Toy',
  },
  {
    art: 'cat-toy',
    title: 'Play time, any time',
    text: 'Wands, tunnels and tracks for curious indoor cats.',
    action: 'Shop cat toys',
    category: 'Cat Toy',
  },
]

// Must match CATEGORIES in Backend/scripts/seed-data.js.
const categories = [
  { name: 'Dog Food', image: '/images/icons/dog-food.svg' },
  { name: 'Cat Food', image: '/images/icons/cat-food.svg' },
  { name: 'Dog Toy', image: '/images/icons/dog-toy.svg' },
  { name: 'Cat Toy', image: '/images/icons/cat-toy.svg' },
]

const Homepage = () => {
  const [deals, setDeals] = useState({ status: 'loading', items: [] })

  // Top Deals are the products with the biggest discount, so anything without
  // a discount can never appear here.
  const loadDeals = useCallback(async () => {
    setDeals({ status: 'loading', items: [] })
    try {
      const response = await axios.get(`${baseUrl}/product`, {
        params: { 'discount[gte]': 1, sort: '-discount,-createdAt' },
      })
      const items = (response.data?.data?.product || []).filter((item) => item.discount > 0)
      setDeals({ status: 'ready', items })
    } catch (err) {
      setDeals({ status: 'error', items: [] })
    }
  }, [])

  useEffect(() => {
    loadDeals()
  }, [loadDeals])

  return (
    <>
      <Swiper
        slidesPerView={1}
        loop={true}
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        modules={[Pagination, Autoplay]}
        className='heroSwiper'
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={slide.art}>
            <Link to={storeLink(slide.category)} className='heroSlide'>
              <picture>
                <source media='(max-width: 575px)' srcSet={`/images/banners/${slide.art}-mobile.webp`} />
                <img src={`/images/banners/${slide.art}.webp`} alt='' className='heroArt' />
              </picture>
              <div className='heroText'>
                {index === 0 ? (
                  <h1 className='heroTitle'>{slide.title}</h1>
                ) : (
                  <h2 className='heroTitle'>{slide.title}</h2>
                )}
                <p className='heroLead'>{slide.text}</p>
                <span className='heroAction'>{slide.action}</span>
              </div>
            </Link>
          </SwiperSlide>
        ))}
      </Swiper>

      <nav className='categoryGrid' aria-label='Shop by category'>
        {categories.map((category) => (
          <Link key={category.name} to={storeLink(category.name)} className='category-button'>
            <img src={category.image} alt='' />
            <span>{category.name}</span>
          </Link>
        ))}
      </nav>

      {!(deals.status === 'ready' && deals.items.length === 0) && (
        <section className='topDeals'>
          <div className='topDealsInner'>
            <h2 className='topDealsHeading'>Top Deals</h2>
            {deals.status === 'error' && (
              <p className='topDealsMessage'>
                We could not load today&apos;s deals.{' '}
                <button type='button' className='topDealsRetry' onClick={loadDeals}>
                  Try again
                </button>
              </p>
            )}
            {deals.status === 'loading' && (
              <div className='dealSkeletons' role='status' aria-label='Loading deals'>
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className='dealSkeleton' />
                ))}
              </div>
            )}
            {deals.status === 'ready' && (
              <Swiper
                spaceBetween={16}
                breakpoints={{
                  0: { slidesPerView: 1.5 },
                  480: { slidesPerView: 2.3 },
                  768: { slidesPerView: 3 },
                  1024: { slidesPerView: 4 },
                  1300: { slidesPerView: 5 },
                }}
                navigation={true}
                modules={[Navigation]}
                className='dealsSwiper'
              >
                {deals.items.map((item) => (
                  <SwiperSlide key={item._id}>
                    <ProductCard data={item} />
                  </SwiperSlide>
                ))}
              </Swiper>
            )}
          </div>
        </section>
      )}
    </>
  )
}

export default Homepage

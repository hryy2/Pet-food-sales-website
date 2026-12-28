import React, { useState, useEffect } from 'react'
import './Store.css'
import ProductCard from '../../Components/ProductCard/ProductCard'
import { basisSortProduct } from '../../assets/ImportantData/SortBasis'
import { categoryFilter, ratingsFilter } from '../../assets/ImportantData/filterCategory'
import { useSearchParams } from 'react-router-dom'
import { AiOutlineClose } from 'react-icons/ai'
import { useSelector, useDispatch } from 'react-redux'
import { getProduct } from '../../services/Products/ProductsActions'
import ClipLoader from 'react-spinners/ClipLoader'

const PAGE_SIZE = 8 // same as the backend
const RATING = 'totalRatings[gte]'

// The URL is the only place the filters are kept, so a refresh, the back
// button and a shared link all show the same products.
const Store = () => {
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const { product: products = [], totalPages = 1, totalProducts } =
    useSelector((state) => state.product.Product?.data) || {}
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)

  const query = searchParams.toString()
  const page = Math.max(parseInt(searchParams.get('page'), 10) || 1, 1)
  const category = searchParams.get('category') || ''
  const search = searchParams.get('search') || ''

  useEffect(() => {
    let current = true
    setStatus('loading')
    dispatch(getProduct(query)).then((error) => {
      if (current) setStatus(error ? 'error' : 'ready')
    })
    return () => {
      current = false
    }
  }, [dispatch, query, attempt])

  // Changing a filter goes back to page 1: page 3 of the old results may not
  // exist in the new ones.
  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams)
    Object.entries({ page: '', ...changes }).forEach(([key, value]) => {
      if (value) next.set(key, value)
      else next.delete(key)
    })
    setSearchParams(next)
  }

  const goToPage = (number) => {
    updateParams({ page: number > 1 ? String(number) : '' })
    window.scrollTo({ top: 0 })
  }

  const first = (page - 1) * PAGE_SIZE + 1
  const last = first + products.length - 1

  return (
    <section className='store'>
      <h1 className='storeHeading'>{category || (search ? 'Search results' : 'All products')}</h1>

      <div className='storeFilters'>
        <label className='storeFilter'>
          <span>Category</span>
          <select value={category} onChange={(e) => updateParams({ category: e.target.value })}>
            <option value=''>All categories</option>
            {categoryFilter.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className='storeFilter'>
          <span>Rating</span>
          <select value={searchParams.get(RATING) || ''} onChange={(e) => updateParams({ [RATING]: e.target.value })}>
            <option value=''>All ratings</option>
            {ratingsFilter.map((item) => (
              <option key={item.rating} value={item.rating}>
                {item.rating} ★ & above
              </option>
            ))}
          </select>
        </label>
        <label className='storeFilter storeSort'>
          <span>Sort by</span>
          <select value={searchParams.get('sort') || ''} onChange={(e) => updateParams({ sort: e.target.value })}>
            {basisSortProduct.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {search && (
        <p className='storeChipRow'>
          <span className='storeChip'>
            Search: {search}
            <button type='button' aria-label='Clear search' onClick={() => updateParams({ search: '' })}>
              <AiOutlineClose size={12} aria-hidden='true' />
            </button>
          </span>
        </p>
      )}

      {status === 'loading' && (
        <div className='storeMessage'>
          <ClipLoader color='#52ab98' size={35} aria-label='Loading products' />
        </div>
      )}

      {status === 'error' && (
        <div className='storeMessage'>
          <p>We could not load the products. Please check your connection.</p>
          <button type='button' className='storeButton' onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && products.length === 0 && (
        <div className='storeMessage'>
          <img src='/images/illustrations/no-results.webp' width={240} height={192} alt='' />
          <p>No products match your {search ? 'search' : 'filters'}.</p>
          <button type='button' className='storeButton' onClick={() => setSearchParams({})}>
            Show all products
          </button>
        </div>
      )}

      {status === 'ready' && products.length > 0 && (
        <>
          <p className='storeCount'>
            {totalProducts > products.length
              ? `Showing ${first}-${last} of ${totalProducts} products`
              : `${products.length} ${products.length === 1 ? 'product' : 'products'}`}
          </p>
          <div className='storeGrid'>
            {products.map((item) => (
              <ProductCard key={item._id} data={item} />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className='storePages' aria-label='Pages'>
              <button type='button' disabled={page === 1} onClick={() => goToPage(page - 1)}>
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
                <button
                  key={number}
                  type='button'
                  aria-label={`Page ${number}`}
                  aria-current={number === page ? 'page' : undefined}
                  onClick={() => goToPage(number)}
                >
                  {number}
                </button>
              ))}
              <button type='button' disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  )
}

export default Store

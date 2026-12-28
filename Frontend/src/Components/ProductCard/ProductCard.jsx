import './ProductCard.css'
import ReactStars from 'react-rating-stars-component'
import { formatPrice, discountedUnitPrice } from '../../utils/price'
import { PLACEHOLDER_IMAGE, showPlaceholder } from '../../utils/productImage'
import { Link } from 'react-router-dom'

const ProductCard = ({ data }) => {
  const imageUrl = data?.images?.[0]?.url || PLACEHOLDER_IMAGE
  const title = data?.title || 'Untitled product'
  const rating = Number(data?.totalRatings) || 0
  const discount = Number(data?.discount) || 0

  return (
    <Link className='productCard' to={`/productdetail/${data?._id}`}>
      <div className='productCardImgContainer'>
        <img src={imageUrl} alt='' className='productCardImg' loading='lazy' onError={showPlaceholder} />
        {discount > 0 && <span className='cardTags'>{discount}% off</span>}
      </div>

      <div className='productCardContent'>
        <p className='productCompany'>{data?.brand}</p>
        <p className='productHead' title={title}>
          {title}
        </p>

        <div className='productCardRating'>
          {rating > 0 ? (
            <ReactStars key={rating} edit={false} count={5} value={rating} size={18} activeColor='#FFA534' />
          ) : (
            'No ratings yet'
          )}
        </div>

        <p className='productCardPrice'>
          <span>{formatPrice(discountedUnitPrice(data))}</span>
          {discount > 0 && <s className='productCardBeforePrice'>{formatPrice(data?.price)}</s>}
        </p>
      </div>
    </Link>
  )
}

export default ProductCard

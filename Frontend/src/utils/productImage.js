export const PLACEHOLDER_IMAGE = '/images/illustrations/product-placeholder.webp'

// onError handler: swaps a picture that cannot be loaded for the placeholder.
export const showPlaceholder = (event) => {
  const image = event.currentTarget
  if (!image.src.endsWith(PLACEHOLDER_IMAGE)) image.src = PLACEHOLDER_IMAGE
}

// formatAddress(...) -> "1 Queen Street, Grey Lynn, Auckland, Auckland 1010"
export const formatAddress = (item) =>
  `${[item.address, item.locality, item.city, item.state].filter(Boolean).join(', ')} ${item.pincode || ''}`.trim()

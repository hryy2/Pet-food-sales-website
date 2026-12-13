const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

// Unit price after the product's percentage discount, rounded to cents.
const discountedUnitPrice = (product) => {
  const price = Number(product.price) || 0;
  const discount = Math.min(Math.max(Number(product.discount) || 0, 0), 100);
  return roundMoney(price * (1 - discount / 100));
};

module.exports = { roundMoney, discountedUnitPrice };

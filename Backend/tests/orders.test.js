const mongoose = require("mongoose");
const Cart = require("../models/cartModel");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const { setupDatabase, createUser, createAdmin, createProduct, addressData, api, auth } = require("./helpers");

setupDatabase();

const addAddress = async (token) => {
  const res = await api()
    .post("/api/user/save-address")
    .set(auth(token))
    .send(addressData());
  return res.body.address[0];
};

const addToCart = (token, product, quantity, extra = {}) =>
  api()
    .post("/api/user/add-to-cart")
    .set(auth(token))
    .send({ productId: product._id.toString(), quantity, size: "1kg", color: "Red-#f00", ...extra });

describe("cart", () => {
  test("an empty cart is returned as 200 with no products", async () => {
    const { token } = await createUser();
    const res = await api().get("/api/user/cart").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.products).toEqual([]);
    expect(res.body.totalPrice).toBe(0);
  });

  test("the cart total uses database prices; a client price is ignored", async () => {
    const { token } = await createUser();
    const product = await createProduct({ price: 50, discount: 10 });
    const add = await addToCart(token, product, 2, { price: 1 });
    expect(add.status).toBe(200);
    expect(add.body.products[0].price).toBeUndefined();

    const cart = await api().get("/api/user/cart").set(auth(token));
    expect(cart.status).toBe(200);
    expect(cart.body.totalPrice).toBe(90);
  });

  test("adding the same variant again increments quantity; decreasing below 1 is rejected", async () => {
    const { token } = await createUser();
    const product = await createProduct();
    await addToCart(token, product, 1);
    const res = await addToCart(token, product, 2);
    expect(res.body.products).toHaveLength(1);
    expect(res.body.products[0].quantity).toBe(3);
    expect((await addToCart(token, product, -3)).status).toBe(400);
    expect((await addToCart(token, product, -1)).body.products[0].quantity).toBe(2);
  });

  test("two first adds at the same moment share one cart", async () => {
    const { user, token } = await createUser();
    const products = await Promise.all([createProduct(), createProduct()]);
    const results = await Promise.all(products.map((product) => addToCart(token, product, 1)));
    expect(results.map((res) => res.status)).toEqual([200, 200]);
    const carts = await Cart.find({ userId: user._id });
    expect(carts).toHaveLength(1);
    expect(carts[0].products).toHaveLength(2);
  });

  test("a cart needs a user, and a user can only have one", async () => {
    const { user } = await createUser();
    await expect(Cart.create({ products: [] })).rejects.toThrow(/userId/);
    await Cart.create({ userId: user._id });
    await expect(Cart.create({ userId: user._id })).rejects.toMatchObject({ code: 11000 });
  });

  test("adding more than the available stock is rejected", async () => {
    const { token } = await createUser();
    const product = await createProduct({ quantity: 2 });
    expect((await addToCart(token, product, 3)).status).toBe(400);
  });

  test("the quantity can be lowered after the stock dropped below it", async () => {
    const { token } = await createUser();
    const product = await createProduct({ quantity: 5 });
    await addToCart(token, product, 5);
    await Product.updateOne({ _id: product._id }, { quantity: 2 });
    const lowered = await addToCart(token, product, -1);
    expect(lowered.status).toBe(200);
    expect(lowered.body.products[0].quantity).toBe(4);
    expect((await addToCart(token, product, 1)).status).toBe(400);
  });

  test("invalid input is rejected with 400/404", async () => {
    const { token } = await createUser();
    const product = await createProduct();
    expect((await addToCart(token, product, 0)).status).toBe(400);
    expect((await addToCart(token, product, 1.5)).status).toBe(400);
    expect((await addToCart(token, product, 1, { size: "" })).status).toBe(400);
    expect((await addToCart(token, { _id: "nope" }, 1)).status).toBe(400);
    expect((await addToCart(token, { _id: new mongoose.Types.ObjectId() }, 1)).status).toBe(404);
  });

  test("remove-from-cart removes the line by its cart line id", async () => {
    const { token } = await createUser();
    const product = await createProduct();
    const add = await addToCart(token, product, 1);
    const lineId = add.body.products[0]._id;

    const res = await api().delete(`/api/user/remove-from-cart/${lineId}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(0);

    const again = await api().delete(`/api/user/remove-from-cart/${lineId}`).set(auth(token));
    expect(again.status).toBe(404);
  });
});

describe("create order", () => {
  test("the amount is computed server-side, stock is decremented and the cart is emptied", async () => {
    const { user, token } = await createUser();
    const address = await addAddress(token);
    const food = await createProduct({ price: 50, discount: 10, quantity: 10 });
    const toy = await createProduct({ title: "Toy", price: 19.99, discount: 0, quantity: 5 });
    await addToCart(token, food, 2);
    await addToCart(token, food, 1, { color: "Blue-#00f" });
    await addToCart(token, toy, 1);

    const res = await api()
      .post("/api/user/cart/create-order")
      .set(auth(token))
      .send({ COD: "true", totalPriceAfterDiscount: 1, address });
    expect(res.status).toBe(201);

    const order = await Order.findOne({ orderBy: user._id });
    // 3 x 45.00 + 1 x 19.99
    expect(order.paymentIntent.amount).toBe(154.99);
    expect(order.paymentIntent.currency).toBe("nzd");
    expect(order.products).toHaveLength(3);
    expect(order.products[0].address.city).toBe("Auckland");

    const [foodAfter, toyAfter] = await Promise.all([Product.findById(food._id), Product.findById(toy._id)]);
    expect(foodAfter.quantity).toBe(7);
    expect(foodAfter.sold).toBe(3);
    expect(toyAfter.quantity).toBe(4);
    expect(toyAfter.sold).toBe(1);

    const cart = await Cart.findOne({ userId: user._id });
    expect(cart.products).toHaveLength(0);
  });

  test("insufficient stock fails the whole order and rolls back reserved stock", async () => {
    const { user, token } = await createUser();
    const address = await addAddress(token);
    const food = await createProduct({ quantity: 10 });
    const toy = await createProduct({ title: "Toy", quantity: 5 });
    await addToCart(token, food, 2);
    await addToCart(token, toy, 3);
    // Stock dropped after the items were added to the cart.
    await Product.updateOne({ _id: toy._id }, { quantity: 1 });

    const res = await api().post("/api/user/cart/create-order").set(auth(token)).send({ COD: true, address });
    expect(res.status).toBe(400);
    expect((await Product.findById(food._id)).quantity).toBe(10);
    expect((await Product.findById(toy._id)).quantity).toBe(1);
    expect(await Order.countDocuments()).toBe(0);
    expect((await Cart.findOne({ userId: user._id })).products).toHaveLength(2);
  });

  test("an empty or missing cart returns 400", async () => {
    const { token } = await createUser();
    const address = await addAddress(token);
    const res = await api().post("/api/user/cart/create-order").set(auth(token)).send({ COD: true, address });
    expect(res.status).toBe(400);
  });

  test("the delivery address must be one of the user's saved addresses", async () => {
    const { token } = await createUser();
    const product = await createProduct();
    await addToCart(token, product, 1);
    const res = await api()
      .post("/api/user/cart/create-order")
      .set(auth(token))
      .send({ COD: true, address: { _id: new mongoose.Types.ObjectId(), city: "Fake" } });
    expect(res.status).toBe(400);
  });
});

describe("order access", () => {
  const placeOrder = async () => {
    const owner = await createUser();
    const address = await addAddress(owner.token);
    const product = await createProduct();
    await addToCart(owner.token, product, 1);
    await api().post("/api/user/cart/create-order").set(auth(owner.token)).send({ COD: true, address });
    const order = await Order.findOne({ orderBy: owner.user._id });
    return { owner, order };
  };

  test("orders can only be read by their owner or an admin", async () => {
    const { owner, order } = await placeOrder();
    const stranger = await createUser();
    const admin = await createAdmin();

    expect((await api().get(`/api/user/getorderbyorderid/${order._id}`).set(auth(owner.token))).status).toBe(200);
    expect((await api().get(`/api/user/getorderbyorderid/${order._id}`).set(auth(stranger.token))).status).toBe(403);
    expect((await api().get(`/api/user/getorderbyorderid/${order._id}`).set(auth(admin.token))).status).toBe(200);

    expect((await api().get(`/api/user/getorderbyuser/${owner.user._id}`).set(auth(stranger.token))).status).toBe(403);
    const mine = await api().get(`/api/user/getorderbyuser/${owner.user._id}`).set(auth(owner.token));
    expect(mine.status).toBe(200);
    expect(mine.body).toHaveLength(1);
  });

  test("only admins can update order status, and only to a valid status", async () => {
    const { owner, order } = await placeOrder();
    const admin = await createAdmin();
    const url = `/api/user/order/update-order/${order._id}`;
    expect((await api().put(url).set(auth(owner.token)).send({ status: "Delivered" })).status).toBe(403);
    expect((await api().put(url).set(auth(admin.token)).send({ status: "Bogus" })).status).toBe(400);
    expect((await api().put(url).set(auth(admin.token)).send({})).status).toBe(400);
    const ok = await api().put(url).set(auth(admin.token)).send({ status: "Delivered" });
    expect(ok.status).toBe(200);
    expect(ok.body.orderStatus).toBe("Delivered");
  });
});

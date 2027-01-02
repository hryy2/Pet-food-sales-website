jest.mock("../controller/emailCtrl", () => jest.fn(() => Promise.resolve()));

const mongoose = require("mongoose");
const sendEmail = require("../controller/emailCtrl");
const User = require("../models/userModel");
const { MAX_OTP_ATTEMPTS } = require("../controller/authCtrl");
const {
  setupDatabase,
  userData,
  createUser,
  createAdmin,
  createProduct,
  addressData,
  api,
  auth,
  expectNoSecrets,
} = require("./helpers");

setupDatabase();

beforeEach(() => sendEmail.mockClear());

describe("authentication and authorization", () => {
  test("DELETE /api/user/:id without a token returns 401 and deletes nothing", async () => {
    const { user } = await createUser();
    const res = await api().delete(`/api/user/${user._id}`);
    expect(res.status).toBe(401);
    expect(await User.exists({ _id: user._id })).toBeTruthy();
  });

  test.each([
    ["get", "/api/user/all-users"],
    ["get", "/api/user/get-all-order"],
    ["get", `/api/user/getorderbyorderid/${new mongoose.Types.ObjectId()}`],
    ["get", "/api/enquiry"],
    ["get", `/api/enquiry/${new mongoose.Types.ObjectId()}`],
  ])("%s %s without a token returns 401", async (method, url) => {
    const res = await api()[method](url);
    expect(res.status).toBe(401);
  });

  test("a regular user gets 403 from every admin endpoint", async () => {
    const { token } = await createUser();
    const { user: victim } = await createUser();
    const product = await createProduct();
    const id = new mongoose.Types.ObjectId();
    const calls = [
      ["get", "/api/user/all-users"],
      ["get", "/api/user/get-all-order"],
      ["delete", `/api/user/${victim._id}`],
      ["put", `/api/user/block-user/${victim._id}`],
      ["put", `/api/user/unblock-user/${victim._id}`],
      ["put", `/api/user/order/update-order/${id}`],
      ["post", "/api/product"],
      ["put", `/api/product/${product._id}`],
      ["delete", `/api/product/${product._id}`],
      ["post", "/api/product/upload"],
      ["delete", "/api/product/deleteImages/some-id"],
      ["post", "/api/brand"],
      ["put", `/api/brand/${id}`],
      ["delete", `/api/brand/${id}`],
      ["post", "/api/productCategory"],
      ["put", `/api/productCategory/${id}`],
      ["delete", `/api/productCategory/${id}`],
      ["get", "/api/enquiry"],
      ["get", `/api/enquiry/${id}`],
      ["put", `/api/enquiry/${id}`],
      ["delete", `/api/enquiry/${id}`],
    ];
    for (const [method, url] of calls) {
      const res = await api()[method](url).set(auth(token)).send({ title: "x", isBlocked: true });
      expect({ method, url, status: res.status }).toEqual({ method, url, status: 403 });
    }
    const fresh = await User.findById(victim._id);
    expect(fresh).not.toBeNull();
    expect(fresh.isBlocked).toBe(false);
  });

  test("an admin can list, block and delete users", async () => {
    const { token } = await createAdmin();
    const { user } = await createUser();

    const list = await api().get("/api/user/all-users").set(auth(token));
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
    expectNoSecrets(list.body);

    const block = await api().put(`/api/user/block-user/${user._id}`).set(auth(token));
    expect(block.status).toBe(200);
    expect((await User.findById(user._id)).isBlocked).toBe(true);

    const unblock = await api().put(`/api/user/unblock-user/${user._id}`).set(auth(token));
    expect(unblock.status).toBe(200);
    expect((await User.findById(user._id)).isBlocked).toBe(false);

    const del = await api().delete(`/api/user/${user._id}`).set(auth(token));
    expect(del.status).toBe(200);
    expectNoSecrets(del.body);
    expect(await User.exists({ _id: user._id })).toBeNull();
  });

  test("an invalid token returns 401", async () => {
    const res = await api().get("/api/user/userdetail").set(auth("not-a-jwt"));
    expect(res.status).toBe(401);
  });

  test("blocked users cannot log in or use an existing token", async () => {
    const { user, token, password } = await createUser();
    await User.updateOne({ _id: user._id }, { isBlocked: true });

    const login = await api().post("/api/user/login").send({ email: user.email, password });
    expect(login.status).toBe(403);
    expect(login.body.token).toBeUndefined();

    const detail = await api().get("/api/user/userdetail").set(auth(token));
    expect(detail.status).toBe(403);
  });

  test("GET /api/user/:id only returns the caller's own account (or any for admin)", async () => {
    const { user: me, token } = await createUser();
    const { user: other } = await createUser();
    const { token: adminToken } = await createAdmin();

    expect((await api().get(`/api/user/${other._id}`).set(auth(token))).status).toBe(403);
    const own = await api().get(`/api/user/${me._id}`).set(auth(token));
    expect(own.status).toBe(200);
    expectNoSecrets(own.body);
    expect((await api().get(`/api/user/${other._id}`).set(auth(adminToken))).status).toBe(200);
  });
});

describe("registration and profile", () => {
  test("registering with role: admin creates a normal user", async () => {
    const data = userData({ role: "admin", isBlocked: true, isVerified: false });
    const res = await api().post("/api/user/register").send(data);
    expect(res.status).toBe(201);
    expectNoSecrets(res.body);

    const saved = await User.findOne({ email: data.email }).select("+password");
    expect(saved.role).toBe("user");
    expect(saved.isBlocked).toBe(false);
    expect(saved.isVerified).toBe(true);
    expect(saved.password).not.toBe(data.password);

    const login = await api().post("/api/user/login").send({ email: data.email, password: data.password });
    expect(login.status).toBe(200);
    expect(login.body.token.token).toEqual(expect.any(String));
    expectNoSecrets(login.body);
  });

  test("registering an existing email returns 409", async () => {
    const data = userData();
    await api().post("/api/user/register").send(data);
    const res = await api().post("/api/user/register").send({ ...data, mobile: "0299999999" });
    expect(res.status).toBe(409);
  });

  test("registration rejects short passwords and missing fields", async () => {
    expect((await api().post("/api/user/register").send(userData({ password: "short" }))).status).toBe(400);
    expect((await api().post("/api/user/register").send({ email: "a@b.c" })).status).toBe(400);
  });

  test("login is not vulnerable to operator injection", async () => {
    await createUser();
    const res = await api()
      .post("/api/user/login")
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(401);
  });

  test("edit-user only updates whitelisted profile fields", async () => {
    const { user, token, password } = await createUser();
    const res = await api()
      .put("/api/user/edit-user")
      .set(auth(token))
      .send({ firstName: "Renamed", role: "admin", isBlocked: true, password: "plaintext", wishlist: [] });
    expect(res.status).toBe(200);
    expect(res.body.firstName).toBe("Renamed");
    expectNoSecrets(res.body);

    const saved = await User.findById(user._id).select("+password");
    expect(saved.role).toBe("user");
    expect(saved.isBlocked).toBe(false);
    expect(saved.password).not.toBe("plaintext");
    expect(await saved.isPasswordMatched(password)).toBe(true);
  });

  test("changing email to one already in use returns 409", async () => {
    const { user: other } = await createUser();
    const { token } = await createUser();
    const res = await api().put("/api/user/edit-user").set(auth(token)).send({ email: other.email });
    expect(res.status).toBe(409);
  });

  test("saving and deleting an address keeps the original password working (pre-save regression)", async () => {
    const { user, token, password } = await createUser();
    const save = await api()
      .post("/api/user/save-address")
      .set(auth(token))
      .send(addressData({ role: "admin" }));
    expect(save.status).toBe(200);
    expectNoSecrets(save.body);
    const addressId = save.body.address[0]._id;
    expect(save.body.address[0].role).toBeUndefined();

    const del = await api().delete(`/api/user/delete-address/${addressId}`).set(auth(token));
    expect(del.status).toBe(200);
    expect((await User.findById(user._id)).address).toHaveLength(0);

    const login = await api().post("/api/user/login").send({ email: user.email, password });
    expect(login.status).toBe(200);
  });

  test("an address with a missing, blank or non-text field is rejected and not saved", async () => {
    const { user, token } = await createUser();
    for (const field of ["name", "mobile", "address", "locality", "city", "state", "pincode"]) {
      for (const value of [undefined, "  ", 5]) {
        const res = await api()
          .post("/api/user/save-address")
          .set(auth(token))
          .send(addressData({ [field]: value }));
        expect(res.status).toBe(400);
        expect(res.body.message).toBe(`${field} is required`);
      }
    }
    expect((await User.findById(user._id)).address).toHaveLength(0);
  });

  test("updatePassword changes the password and requires the current one", async () => {
    const { user, token, password } = await createUser();
    const wrong = await api()
      .put("/api/user/password")
      .set(auth(token))
      .send({ currentPassword: "nope", newPassword: "NewPassword123" });
    expect(wrong.status).toBe(401);

    const ok = await api()
      .put("/api/user/password")
      .set(auth(token))
      .send({ currentPassword: password, newPassword: "NewPassword123" });
    expect(ok.status).toBe(200);

    expect((await api().post("/api/user/login").send({ email: user.email, password })).status).toBe(401);
    expect(
      (await api().post("/api/user/login").send({ email: user.email, password: "NewPassword123" })).status
    ).toBe(200);
  });

  test("no user-facing endpoint returns a password hash", async () => {
    const { user, token } = await createUser();
    const product = await createProduct();
    const address = await api()
      .post("/api/user/save-address")
      .set(auth(token))
      .send(addressData());
    await api()
      .post("/api/user/add-to-cart")
      .set(auth(token))
      .send({ productId: product._id.toString(), quantity: 1, size: "1kg", color: "Red-#f00" });
    await api()
      .post("/api/user/cart/create-order")
      .set(auth(token))
      .send({ COD: true, address: address.body.address[0] });

    const responses = await Promise.all([
      api().get("/api/user/userdetail").set(auth(token)),
      api().get(`/api/user/${user._id}`).set(auth(token)),
      api().get("/api/user/wishlist").set(auth(token)),
      api().put("/api/product/wishlist").set(auth(token)).send({ prodId: product._id.toString() }),
      api().put("/api/user/edit-user").set(auth(token)).send({ gender: "other" }),
      api().get("/api/user/get-order").set(auth(token)),
    ]);
    for (const res of responses) {
      expect(res.status).toBe(200);
      expectNoSecrets(res.body);
    }
    // getOrder still populates the buyer's public details.
    expect(responses[5].body[0].orderBy.email).toBe(user.email);
  });
});

describe("password reset with OTP", () => {
  const requestOtp = async (email) => {
    const res = await api().post("/api/user/forgot-password-token").send({ email });
    expect(res.status).toBe(200);
    if (sendEmail.mock.calls.length === 0) return { res, otp: undefined };
    const { text } = sendEmail.mock.calls[sendEmail.mock.calls.length - 1][0];
    return { res, otp: text.match(/\b(\d{6})\b/)[1] };
  };

  test("returns the same response whether or not the email exists", async () => {
    const { user } = await createUser();
    const known = await requestOtp(user.email);
    const unknown = await api().post("/api/user/forgot-password-token").send({ email: "nobody@example.com" });
    expect(unknown.status).toBe(200);
    expect(unknown.body).toEqual(known.res.body);
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  test("stores only a hash of the OTP", async () => {
    const { user } = await createUser();
    const { otp } = await requestOtp(user.email);
    const saved = await User.findById(user._id).select("+passwordResetToken");
    expect(saved.passwordResetToken).toBeDefined();
    expect(saved.passwordResetToken).not.toContain(otp);
  });

  test("verify-otp accepts the code as number or string, then reset-password works once", async () => {
    const { user, password } = await createUser();
    const { otp } = await requestOtp(user.email);

    const verify = await api().post("/api/user/verify-otp").send({ email: user.email, otp: Number(otp) });
    expect(verify.status).toBe(200);

    const reset = await api()
      .put("/api/user/reset-password")
      .send({ email: user.email, otp, password: "BrandNewPass1" });
    expect(reset.status).toBe(200);

    expect((await api().post("/api/user/login").send({ email: user.email, password })).status).toBe(401);
    expect(
      (await api().post("/api/user/login").send({ email: user.email, password: "BrandNewPass1" })).status
    ).toBe(200);

    // The code is cleared after use.
    const reuse = await api()
      .put("/api/user/reset-password")
      .send({ email: user.email, otp, password: "AnotherPass1" });
    expect(reuse.status).toBe(400);
  });

  test(`the code is invalidated after ${MAX_OTP_ATTEMPTS} wrong attempts`, async () => {
    const { user } = await createUser();
    const { otp } = await requestOtp(user.email);
    const wrong = otp === "000000" ? "111111" : "000000";

    for (let i = 0; i < MAX_OTP_ATTEMPTS; i += 1) {
      const res = await api().post("/api/user/verify-otp").send({ email: user.email, otp: wrong });
      expect(res.status).toBe(400);
    }
    const res = await api()
      .put("/api/user/reset-password")
      .send({ email: user.email, otp, password: "BrandNewPass1" });
    expect(res.status).toBe(400);
  });

  test("an expired code is rejected", async () => {
    const { user } = await createUser();
    const { otp } = await requestOtp(user.email);
    await User.updateOne({ _id: user._id }, { passwordResetExpires: new Date(Date.now() - 1000) });
    const res = await api().post("/api/user/verify-otp").send({ email: user.email, otp });
    expect(res.status).toBe(400);
  });
});

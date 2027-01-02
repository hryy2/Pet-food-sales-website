const fs = require("fs");
const os = require("os");
const sharp = require("sharp");
const { setupDatabase, createAdmin, api, auth } = require("./helpers");

jest.mock("cloudinary", () => ({
  v2: {
    config: jest.fn(),
    uploader: { upload: jest.fn(async () => ({ secure_url: "https://img.test/a", asset_id: "a", public_id: "p" })) },
  },
}));

setupDatabase();

const stagedFiles = () => fs.readdirSync(os.tmpdir()).filter((name) => name.startsWith("upload-"));
const png = () => sharp({ create: { width: 4, height: 4, channels: 3, background: "#fff" } }).png().toBuffer();

const upload = async (...buffers) => {
  const { token } = await createAdmin();
  const request = api().post("/api/product/upload").set(auth(token));
  buffers.forEach((buffer) => request.attach("images", buffer, { filename: "a.png", contentType: "image/png" }));
  return request;
};

describe("image upload", () => {
  let before;
  beforeEach(() => {
    before = stagedFiles();
  });
  // Whatever the outcome, nothing may stay behind in the temp folder.
  afterEach(() => expect(stagedFiles()).toEqual(before));

  test("a valid image is uploaded", async () => {
    const res = await upload(await png());
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ url: "https://img.test/a", asset_id: "a", public_id: "p" }]);
  });

  test("a file that is not really an image is a 400", async () => {
    const res = await upload(await png(), Buffer.from("not an image"));
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not a valid image/);
  });

  test("a file over the size limit is a 400, not a 500", async () => {
    const res = await upload(Buffer.alloc(1000001));
    expect(res.status).toBe(400);
  });
});

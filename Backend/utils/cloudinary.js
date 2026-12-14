const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY || process.env.API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET || process.env.SECRET,
});

const cloudinaryUploadImg = async (fileToUploads) => {
  try {
    const result = await cloudinary.uploader.upload(fileToUploads, {
      resource_type: "image",
    });

    const response = {
      url: result.secure_url,
      asset_id: result.asset_id,
      public_id: result.public_id,
    };

    return response;
  } catch (error) {
    console.error("Error uploading image:", error);
    throw error; // Re-throw the error to propagate it further
  }
};

const cloudinaryDeleteImg = async (fileToDelete) => {
  try {
    const result = await cloudinary.uploader.destroy(fileToDelete, {
      resource_type: "image",
    });

    const response = {
      url: result.secure_url,
      asset_id: result.asset_id,
      public_id: result.public_id,
    };

    return response;
  } catch (error) {
    console.error("Error deleting image:", error);
    throw error;
  }
};

module.exports = { cloudinaryUploadImg,cloudinaryDeleteImg };

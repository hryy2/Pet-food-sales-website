// True when the signed-in user is the given user, or an admin.
const isSelfOrAdmin = (req, userId) =>
  req.user.role === "admin" || req.user._id.toString() === userId?.toString();

module.exports = isSelfOrAdmin;

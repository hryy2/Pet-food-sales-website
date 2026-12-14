// Returns a new object containing only the allowed keys that are present on source.
const pick = (source, allowed) => {
  const result = {};
  if (!source || typeof source !== "object") return result;
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
};

module.exports = pick;

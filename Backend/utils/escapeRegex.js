// Escapes RegExp metacharacters so user input is matched literally (prevents ReDoS / regex injection).
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = escapeRegex;

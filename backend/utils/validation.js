const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function isNonEmptyString(val, maxLen = 500) {
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= maxLen;
}

function validateEmail(val) {
  if (typeof val !== 'string') return null;
  const normalized = val.trim().toLowerCase();
  if (normalized.length < 3 || normalized.length > 254) return null;
  if (!EMAIL_REGEX.test(normalized)) return null;
  return normalized;
}

function validatePassword(val, minLen = 6, maxLen = 128) {
  if (typeof val !== 'string') return null;
  if (val.length < minLen || val.length > maxLen) return null;
  return val;
}

function isValidObjectId(val) {
  return typeof val === 'string' && OBJECT_ID_REGEX.test(val);
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function boundSearch(val, maxLen = 64) {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed ? escapeRegex(trimmed) : '';
}

function validateDate(val) {
  if (typeof val !== 'string' && !(val instanceof Date)) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function validateNumber(val, { min = -Infinity, max = Infinity } = {}) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  if (val < min || val > max) return null;
  return val;
}

function validateEnum(val, allowed) {
  if (typeof val !== 'string') return null;
  return allowed.includes(val) ? val : null;
}

function validateBoolean(val) {
  return typeof val === 'boolean' ? val : null;
}

function pickAllowedFields(body, allowedFields) {
  if (!isPlainObject(body)) return {};
  const result = {};
  for (const key of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      result[key] = body[key];
    }
  }
  return result;
}

module.exports = {
  isPlainObject,
  isNonEmptyString,
  validateEmail,
  validatePassword,
  isValidObjectId,
  escapeRegex,
  boundSearch,
  validateDate,
  validateNumber,
  validateEnum,
  validateBoolean,
  pickAllowedFields,
};

const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const isValidEmail = (email) => EMAIL_REGEX.test(String(email || '').trim());

const isSafeHttpUrl = (value) => {
  if (!value || !String(value).trim()) {
    return true; // Optional URL fields may be empty
  }
  const trimmed = String(value).trim();
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = {
  isValidObjectId,
  isValidEmail,
  isSafeHttpUrl,
  escapeRegex,
};

"use strict";

class ValidationError extends Error {
  constructor(code, message, path, value) {
    super(message);
    this.name = "ValidationError";
    this.code = code;
    this.path = path || "$";
    if (value !== undefined) this.value = value;
  }
}

function issue(code, message, path, value) {
  const item = { code, message, path: path || "$" };
  if (value !== undefined) item.value = value;
  return item;
}

function result(errors) {
  return { ok: errors.length === 0, errors };
}

module.exports = {
  ValidationError,
  issue,
  result
};

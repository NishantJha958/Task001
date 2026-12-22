const VALID_ROLES = new Set(["owner", "requester", "agent"]);
const REQUIRED_CREATE_FIELDS = ["sku", "name", "quantity", "reorder_level", "role"];
const PATCHABLE_FIELDS = ["name", "quantity", "reorder_level", "role"];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateNonEmptyString(value, field) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return `${field} must be a non-empty string`;
  }
  return null;
}

function validateNonNegativeInt(value, field) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    return `${field} must be an integer >= 0`;
  }
  return null;
}

function validateRole(value) {
  if (typeof value !== "string" || !VALID_ROLES.has(value)) {
    return `role must be one of: ${Array.from(VALID_ROLES).join(", ")}`;
  }
  return null;
}

function validateField(field, value) {
  if (field === "sku" || field === "name") return validateNonEmptyString(value, field);
  if (field === "quantity" || field === "reorder_level") return validateNonNegativeInt(value, field);
  if (field === "role") return validateRole(value);
  return null;
}

/**
 * Validate POST /items payload.
 * Returns { errorStatus, error, details } on failure or { value } on success.
 */
function validateCreatePayload(body) {
  if (!isPlainObject(body) || Object.keys(body).length === 0) {
    return {
      errorStatus: 400,
      error: "Request body must be a non-empty JSON object",
      details: ["Provide sku, name, quantity, reorder_level, and role"],
    };
  }

  const missing = REQUIRED_CREATE_FIELDS.filter(
    (field) => body[field] === undefined || body[field] === null
  );
  if (missing.length > 0) {
    return {
      errorStatus: 400,
      error: "Missing required fields",
      details: missing.map((f) => `${f} is required`),
    };
  }

  const details = [];
  for (const field of REQUIRED_CREATE_FIELDS) {
    const err = validateField(field, body[field]);
    if (err) details.push(err);
  }

  if (details.length > 0) {
    return {
      errorStatus: 422,
      error: "Constraint violation",
      details,
    };
  }

  return {
    value: {
      sku: body.sku.trim(),
      name: body.name.trim(),
      quantity: body.quantity,
      reorder_level: body.reorder_level,
      role: body.role,
    },
  };
}

/**
 * Validate PATCH /items/:sku payload.
 * Returns { errorStatus, error, details } on failure or { value } on success.
 */
function validatePatchPayload(body) {
  if (!isPlainObject(body) || Object.keys(body).length === 0) {
    return {
      errorStatus: 400,
      error: "Request body must be a non-empty JSON object",
      details: ["Provide at least one updatable field: name, quantity, reorder_level, role"],
    };
  }

  if (body.sku !== undefined) {
    return {
      errorStatus: 400,
      error: "sku cannot be modified via PATCH",
      details: ["Remove sku from the request body"],
    };
  }

  const presentFields = PATCHABLE_FIELDS.filter((field) => body[field] !== undefined);
  if (presentFields.length === 0) {
    return {
      errorStatus: 400,
      error: "No updatable fields provided",
      details: ["Allowed fields: name, quantity, reorder_level, role"],
    };
  }

  const details = [];
  const value = {};
  for (const field of presentFields) {
    const err = validateField(field, body[field]);
    if (err) {
      details.push(err);
    } else {
      value[field] = typeof body[field] === "string" && field === "name" ? body[field].trim() : body[field];
    }
  }

  if (details.length > 0) {
    return {
      errorStatus: 422,
      error: "Constraint violation",
      details,
    };
  }

  return { value };
}

module.exports = {
  VALID_ROLES,
  validateCreatePayload,
  validatePatchPayload,
};

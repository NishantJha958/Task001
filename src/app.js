const express = require("express");
const { VALID_ROLES, validateCreatePayload, validatePatchPayload } = require("./validation");

/**
 * Create the Express application wired to the provided inventory store.
 * @param {ReturnType<import("./store").createStore>} store
 */
function createApp(store) {
  const app = express();

  app.use(express.json());

  // Catch malformed JSON payloads cleanly as 400 Bad Request
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({
        error: "Malformed JSON payload",
        details: [err.message],
      });
    }
    return next(err);
  });

  app.get("/items", (req, res) => {
    const { role, low_stock: lowStockRaw } = req.query;

    if (role !== undefined && !VALID_ROLES.has(role)) {
      return res.status(400).json({
        error: "Invalid query parameter",
        details: [`role must be one of: ${Array.from(VALID_ROLES).join(", ")}`],
      });
    }

    let lowStock;
    if (lowStockRaw !== undefined) {
      if (lowStockRaw === "true") lowStock = true;
      else if (lowStockRaw === "false") lowStock = false;
      else {
        return res.status(400).json({
          error: "Invalid query parameter",
          details: ["low_stock must be 'true' or 'false'"],
        });
      }
    }

    const items = store.list({ role, lowStock });
    return res.status(200).json({ count: items.length, items });
  });

  app.get("/items/:sku", (req, res) => {
    const item = store.get(req.params.sku);
    if (!item) {
      return res.status(404).json({
        error: "Item not found",
        sku: req.params.sku,
      });
    }
    return res.status(200).json(item);
  });

  app.post("/items", (req, res) => {
    const parsed = validateCreatePayload(req.body);
    if (parsed.error) {
      return res.status(parsed.errorStatus).json({
        error: parsed.error,
        details: parsed.details,
      });
    }

    if (store.has(parsed.value.sku)) {
      return res.status(409).json({
        error: "Duplicate SKU conflict",
        details: [`Item with sku '${parsed.value.sku}' already exists`],
      });
    }

    const created = store.create(parsed.value);
    return res.status(201).json(created);
  });

  app.patch("/items/:sku", (req, res) => {
    if (!store.has(req.params.sku)) {
      return res.status(404).json({
        error: "Item not found",
        sku: req.params.sku,
      });
    }

    const parsed = validatePatchPayload(req.body);
    if (parsed.error) {
      return res.status(parsed.errorStatus).json({
        error: parsed.error,
        details: parsed.details,
      });
    }

    const updated = store.update(req.params.sku, parsed.value);
    return res.status(200).json(updated);
  });

  return app;
}

module.exports = { createApp };

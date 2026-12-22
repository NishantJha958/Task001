const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_CSV_PATH = path.resolve(__dirname, "..", "practice-data.csv");

/**
 * Add computed `needs_reorder` flag to an inventory item.
 * @param {object} item
 * @returns {object}
 */
function formatItem(item) {
  return {
    sku: item.sku,
    name: item.name,
    quantity: item.quantity,
    reorder_level: item.reorder_level,
    role: item.role,
    needs_reorder: item.quantity <= item.reorder_level,
  };
}

/**
 * Parse practice-data.csv and return unique items keyed by SKU (preserving first occurrence).
 * @param {string} [csvPath]
 * @returns {Map<string, object>}
 */
function loadInitialItems(csvPath = DEFAULT_CSV_PATH) {
  const raw = fs.readFileSync(csvPath, "utf8").trim();
  const lines = raw.split(/\r?\n/);
  const items = new Map();

  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    const [sku, name, quantityRaw, reorderRaw, role] = line.split(",").map((v) => v.trim());
    if (!sku || items.has(sku)) continue;

    items.set(sku, {
      sku,
      name,
      quantity: Number.parseInt(quantityRaw, 10),
      reorder_level: Number.parseInt(reorderRaw, 10),
      role,
    });
  }

  return items;
}

/**
 * Create an in-memory inventory store seeded from practice-data.csv.
 * @param {string} [csvPath]
 */
function createStore(csvPath = DEFAULT_CSV_PATH) {
  const items = loadInitialItems(csvPath);

  return {
    list({ role, lowStock } = {}) {
      const results = [];
      for (const item of items.values()) {
        const formatted = formatItem(item);
        if (role !== undefined && formatted.role !== role) continue;
        if (lowStock !== undefined && formatted.needs_reorder !== lowStock) continue;
        results.push(formatted);
      }
      return results;
    },

    get(sku) {
      const item = items.get(sku);
      return item ? formatItem(item) : null;
    },

    has(sku) {
      return items.has(sku);
    },

    create(data) {
      const record = {
        sku: data.sku,
        name: data.name,
        quantity: data.quantity,
        reorder_level: data.reorder_level,
        role: data.role,
      };
      items.set(record.sku, record);
      return formatItem(record);
    },

    update(sku, patch) {
      const existing = items.get(sku);
      if (!existing) return null;

      const updated = {
        ...existing,
        ...patch,
      };
      items.set(sku, updated);
      return formatItem(updated);
    },
  };
}

module.exports = {
  createStore,
  loadInitialItems,
  formatItem,
};

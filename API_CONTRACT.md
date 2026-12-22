# Inventory API Contract

Simulated inventory API for Task 1. Runs locally on "http://localhost:3000" using JSON.
Initial data comes from "practice-data.csv" (field info is in "data-dictionary.csv").

## Item Fields

- "sku" (string, required): unique item id like "SKU-001". kept as text.
- "name" (string, required): non-empty string, like "Sample B".
- "quantity" (integer, required): must be >= 0.
- "reorder_level" (integer, required): must be >= 0.
- "role" (string, required): must be "owner", "requester", or "agent".
- "needs_reorder" (boolean, read-only): added in responses. true when quantity <= reorder_level.

Note on seeding: "practice-data.csv" has 24 rows where SKU-001 to SKU-008 repeat 3 times. On startup I just keep the first row for each SKU so every SKU is unique in the API.

## Endpoints

### GET /items
Gets all items.
Optional query params:
- "role": filter by "owner", "requester", or "agent"
- "low_stock": "true" or "false"

Responses:
- 200 OK: returns { "count": number, "items": [...] }
- 400 Bad Request: if "role" or "low_stock" query param is invalid

### GET /items/:sku
Gets a single item by its SKU (for example "/items/SKU-001").

Responses:
- 200 OK: returns the item JSON
- 404 Not Found: { "error": "Item not found", "sku": "..." }

### POST /items
Creates a new item.

Example body:
{
  "sku": "SKU-101",
  "name": "Sample Synthetic Item",
  "quantity": 15,
  "reorder_level": 5,
  "role": "owner"
}

Responses:
- 201 Created: returns the created item
- 400 Bad Request: empty body, bad JSON, or missing required fields
- 422 Unprocessable Entity: negative quantity or reorder_level, non-integer numbers, empty sku/name, or invalid role
- 409 Conflict: SKU already exists

### PATCH /items/:sku
Updates one or more fields on an existing item ("name", "quantity", "reorder_level", or "role").

Example body:
{
  "quantity": 12,
  "reorder_level": 5
}

Responses:
- 200 OK: returns the updated item
- 400 Bad Request: empty body, bad JSON, no valid fields sent, or trying to change "sku"
- 404 Not Found: SKU does not exist
- 422 Unprocessable Entity: negative numbers, empty name, or invalid role

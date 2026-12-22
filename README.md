# Inventory API (Task 1)

Simple Express API for managing synthetic inventory items. Supports GET, POST, and PATCH on "/items".

## Files
- "API_CONTRACT.md" and "openapi.yaml": endpoint specs and status codes
- "src/store.js": reads "practice-data.csv" and keeps items in memory
- "src/validation.js": input checks for POST and PATCH
- "src/app.js" and "src/server.js": Express routes and server setup
- "tests/api.test.js": automated tests using Node's built-in test runner
- "evidence/test-output.log" and "validation-results.csv": test run output

## How it works (Input to Output)
1. Server starts and "src/store.js" loads "practice-data.csv" (keeping the first entry per SKU, so SKU-001 through SKU-008).
2. Requests hit Express routes in "src/app.js" and get validated in "src/validation.js".
3. "tests/api.test.js" sends real HTTP requests to a local test server for normal inputs (T01), empty/missing inputs (T02), and invalid/duplicate inputs (T03), and the output is saved in "evidence/test-output.log".

## Setup and Run
Needs Node.js (v22+) and npm.

1. Install express:
   "npm install"

2. Run tests:
   "npm test"

3. Start server (runs on http://localhost:3000):
   "npm start"

## Test Data
All data is synthetic. Along with "practice-data.csv", "tests/api.test.js" uses synthetic test payloads like "SKU-101" (valid), "SKU-102" (missing fields), "SKU-103" (negative quantity), "SKU-104" (invalid role), and "SKU-999" (missing SKU). No real user data or keys anywhere.

## Assumptions and Limitations
- "practice-data.csv" has duplicate SKUs, so only the first row per SKU is loaded on startup.
- Storage is in-memory only, so changes reset when the server stops.
- "role" is just validated as a field ("owner", "requester", "agent"); there is no auth/login middleware.

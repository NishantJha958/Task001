const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createStore } = require("../src/store");
const { createApp } = require("../src/app");

let server;
let baseUrl;

before(async () => {
  const store = createStore();
  const app = createApp(store);
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function request(method, path, body) {
  const options = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, options);
  const data = await res.json();
  return { status: res.status, data };
}

describe("Inventory API Validation Suite", () => {
  it("T01 - Normal input: GET list, GET by SKU, POST create, PATCH update", async () => {
    const listRes = await request("GET", "/items");
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.count, 8);

    const getRes = await request("GET", "/items/SKU-001");
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.sku, "SKU-001");
    assert.equal(getRes.data.quantity, 9);

    const createRes = await request("POST", "/items", {
      sku: "SKU-101",
      name: "Sample Synthetic Item",
      quantity: 15,
      reorder_level: 5,
      role: "owner",
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.sku, "SKU-101");
    assert.equal(createRes.data.needs_reorder, false);

    const patchRes = await request("PATCH", "/items/SKU-001", {
      quantity: 4,
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.quantity, 4);
    assert.equal(patchRes.data.needs_reorder, true);
  });

  it("T02 - Missing or empty input: empty POST, missing fields POST, empty PATCH", async () => {
    const emptyPost = await request("POST", "/items", {});
    assert.equal(emptyPost.status, 400);
    assert.equal(emptyPost.data.error, "Request body must be a non-empty JSON object");

    const missingFieldsPost = await request("POST", "/items", {
      sku: "SKU-102",
    });
    assert.equal(missingFieldsPost.status, 400);
    assert.equal(missingFieldsPost.data.error, "Missing required fields");

    const emptyPatch = await request("PATCH", "/items/SKU-001", {});
    assert.equal(emptyPatch.status, 400);
    assert.equal(emptyPatch.data.error, "Request body must be a non-empty JSON object");
  });

  it("T03 - Constraint violation: negative quantity, invalid role, duplicate SKU, 404", async () => {
    const negQty = await request("POST", "/items", {
      sku: "SKU-103",
      name: "Sample Synthetic Negative",
      quantity: -5,
      reorder_level: 2,
      role: "agent",
    });
    assert.equal(negQty.status, 422);
    assert.equal(negQty.data.error, "Constraint violation");

    const badRole = await request("POST", "/items", {
      sku: "SKU-104",
      name: "Sample Synthetic Role",
      quantity: 5,
      reorder_level: 2,
      role: "admin",
    });
    assert.equal(badRole.status, 422);
    assert.equal(badRole.data.error, "Constraint violation");

    const dupSku = await request("POST", "/items", {
      sku: "SKU-001",
      name: "Duplicate SKU",
      quantity: 10,
      reorder_level: 3,
      role: "owner",
    });
    assert.equal(dupSku.status, 409);
    assert.equal(dupSku.data.error, "Duplicate SKU conflict");

    const badPatch = await request("PATCH", "/items/SKU-001", {
      reorder_level: -1,
    });
    assert.equal(badPatch.status, 422);

    const notFound = await request("GET", "/items/SKU-999");
    assert.equal(notFound.status, 404);
  });
});


import test, { describe } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import app from "../src/app.js";

describe("E-WORLD API", () => {
  test("GET / returns API information", async () => {
    const response = await request(app).get("/");

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.message, "Welcome to E-WORLD API");
    assert.ok(response.body.requestId);
  });

  test("GET /api/health returns healthy status", async () => {
    const response = await request(app).get("/api/health");

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "healthy");
    assert.equal(response.body.service, "e-world-api");
  });

  test("GET /api/health/ready reports database readiness", async () => {
    const response = await request(app).get("/api/health/ready");

    assert.ok([200, 503].includes(response.status));

    if (response.status === 200) {
      assert.equal(response.body.database, "connected");
    } else {
      assert.equal(response.body.database, "disconnected");
    }
  });

  test("Unknown routes return structured 404 errors", async () => {
    const response = await request(app).get("/api/does-not-exist");

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, "ROUTE_NOT_FOUND");
    assert.ok(response.body.requestId);
  });

  test("Every request receives a unique request ID", async () => {
    const first = await request(app).get("/");
    const second = await request(app).get("/");

    assert.ok(first.headers["x-request-id"]);
    assert.ok(second.headers["x-request-id"]);

    assert.notEqual(
      first.headers["x-request-id"],
      second.headers["x-request-id"]
    );
  });
});
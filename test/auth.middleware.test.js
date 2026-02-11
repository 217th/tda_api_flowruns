const test = require("node:test");
const assert = require("node:assert/strict");

const {
  extractBearerToken,
  createApiKeyAuthMiddleware
} = require("../src/middleware/auth");

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test("extractBearerToken parses valid bearer header", () => {
  assert.equal(extractBearerToken("Bearer abc123"), "abc123");
  assert.equal(extractBearerToken("bearer xyz"), "xyz");
});

test("extractBearerToken returns empty for invalid header", () => {
  assert.equal(extractBearerToken("Basic abc"), "");
  assert.equal(extractBearerToken("Bearer"), "");
  assert.equal(extractBearerToken(""), "");
});

test("auth middleware returns 401 for invalid token", () => {
  const req = { headers: { authorization: "Bearer wrong" }, requestId: "r1" };
  const res = createRes();
  let nextCalled = false;

  const middleware = createApiKeyAuthMiddleware({
    apiKey: "secret",
    logger: { log: () => {} }
  });
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error.code, "UNAUTHORIZED");
});

test("auth middleware passes for valid token", () => {
  const req = { headers: { authorization: "Bearer secret" }, requestId: "r2" };
  const res = createRes();
  let nextCalled = false;

  const middleware = createApiKeyAuthMiddleware({
    apiKey: "secret",
    logger: { log: () => {} }
  });
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, 200);
});


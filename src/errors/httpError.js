class HttpError extends Error {
  constructor({ status, code, message, details }) {
    super(message || code || "HTTP_ERROR");
    this.name = "HttpError";
    this.status = status || 500;
    this.code = code || "INTERNAL_ERROR";
    this.details = Array.isArray(details) ? details : [];
  }
}

function normalizeError(error) {
  if (error instanceof HttpError) {
    return error;
  }

  const firestoreCode = String(error && error.code ? error.code : "").toLowerCase();
  const transientFirestoreCodes = new Set([
    "unavailable",
    "deadline-exceeded",
    "resource-exhausted",
    "aborted",
    "internal",
    "13",
    "14",
    "10",
    "8"
  ]);

  if (transientFirestoreCodes.has(firestoreCode)) {
    return new HttpError({
      status: 503,
      code: "FIRESTORE_UNAVAILABLE",
      message: "firestore is unavailable"
    });
  }

  return new HttpError({
    status: 500,
    code: "INTERNAL_ERROR",
    message: "unexpected error"
  });
}

module.exports = {
  HttpError,
  normalizeError
};


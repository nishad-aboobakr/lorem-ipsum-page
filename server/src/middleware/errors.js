export class HttpError extends Error {
  constructor(status, message, code = "error") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function notFound(req, res) {
  res.status(404).json({ error: "Not found.", code: "not_found" });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, code: err.code });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: "That upload is too big. Try a smaller picture.", code: "too_big" });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid request body.", code: "bad_json" });
  }
  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({ error: "Origin not allowed.", code: "cors" });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again.", code: "server_error" });
}

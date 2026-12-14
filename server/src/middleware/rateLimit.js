// Small in-memory fixed-window limiter (one instance on Render, so memory is enough).
export function rateLimit({ windowMs = 15 * 60 * 1000, max = 20 } = {}) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = `${req.ip}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.set("Retry-After", String(Math.ceil((entry.reset - now) / 1000)));
      return res.status(429).json({ error: "Too many attempts. Please wait a few minutes and try again.", code: "rate_limited" });
    }
    next();
  };
}

/** Counts failures per key (an email) and blocks the key once it has too many in the window. */
export function accountGuard({ windowMs = 15 * 60 * 1000, max = 8 } = {}) {
  const fails = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of fails) if (v.reset <= now) fails.delete(k);
  }, windowMs).unref();
  const live = (key) => {
    const entry = fails.get(key);
    return entry && entry.reset > Date.now() ? entry : null;
  };
  return {
    blocked: (key) => (live(key)?.count || 0) >= max,
    fail(key) {
      const entry = live(key) || { count: 0, reset: Date.now() + windowMs };
      entry.count += 1;
      fails.set(key, entry);
    },
    clear: (key) => fails.delete(key),
  };
}

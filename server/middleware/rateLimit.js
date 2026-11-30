function createRateLimiter(windowMs, maxRequests) {
  const requestsByIp = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    let record = requestsByIp.get(ip);

    if (!record || record.resetAt <= now) {
      record = { count: 0, resetAt: now + windowMs };
      requestsByIp.set(ip, record);
    }

    if (record.count >= maxRequests) {
      res.set("Retry-After", String(Math.ceil((record.resetAt - now) / 1000)));
      return res
        .status(429)
        .json({ error: "Too many requests. Please try again later." });
    }

    record.count += 1;
    if (requestsByIp.size > 5000) {
      for (const [clientIp, clientRecord] of requestsByIp) {
        if (clientRecord.resetAt <= now) requestsByIp.delete(clientIp);
      }
    }

    next();
  };
}

const limitApiRequests = createRateLimiter(60 * 1000, 20);
const limitAuthRequests = createRateLimiter(15 * 60 * 1000, 10);

export { limitApiRequests, limitAuthRequests };

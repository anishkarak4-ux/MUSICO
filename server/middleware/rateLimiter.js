// Simple in-memory token-bucket rate limiter middleware
const requestCounts = new Map();
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 120; // 120 requests per minute

module.exports = (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress || '127.0.0.1';
    const now = Date.now();

    const record = requestCounts.get(ip) || { count: 0, resetAt: now + WINDOW_MS };

    if (now > record.resetAt) {
        record.count = 1;
        record.resetAt = now + WINDOW_MS;
    } else {
        record.count++;
    }

    requestCounts.set(ip, record);

    if (record.count > MAX_REQUESTS) {
        return res.status(429).json({
            success: false,
            error: 'Too many requests. Please slow down.',
            retryAfterSeconds: Math.ceil((record.resetAt - now) / 1000)
        });
    }

    next();
};

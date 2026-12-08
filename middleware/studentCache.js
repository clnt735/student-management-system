const NodeCache = require('node-cache');

const studentCache = new NodeCache({
    stdTTL: 60,
    checkperiod: 120
});

// Each page/limit combination gets its own cache key.
const buildKey = (req) => {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    return `students_page_${page}_limit_${limit}`;
};

const cacheStudents = (req, res, next) => {
    const key = buildKey(req);
    const cachedData = studentCache.get(key);

    if (cachedData) {
        res.set('X-Cache', 'HIT');
        return res.status(200).json(cachedData);
    }
    res.set('X-Cache', 'MISS');
    // Keep the original res.json method.
    const originalJson = res.json.bind(res);
    res.json = (data) => {
        // Cache only successful responses.
        if (res.statusCode === 200) {
            studentCache.set(key, data);
        }
        return originalJson(data);
    };

    next();
};

// Clears every cached page so no stale list can be returned.
const clearStudentCache = (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode < 300) studentCache.flushAll();
  });
  next();
};

module.exports = {
    cacheStudents,
    clearStudentCache
};
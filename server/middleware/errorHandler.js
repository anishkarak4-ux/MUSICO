// Standardized centralized error handling middleware
module.exports = (err, req, res, next) => {
    console.error(`[Error] ${req.method} ${req.url}:`, err.message);

    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    res.status(statusCode).json({
        success: false,
        error: message,
        statusCode,
        timestamp: new Date().toISOString()
    });
};

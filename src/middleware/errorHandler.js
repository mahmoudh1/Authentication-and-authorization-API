const logger = require('../utils/logger');
const config = require('../config');

class AppError extends Error {
    constructor(message, statusCode, code) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

const errorHandler = (err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.message = err.message || 'Internal Server Error';

    logger.error({
        message: err.message,
        stack: err.stack,
        statusCode: err.statusCode,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        userId: req.user?.id,
    });

    if (config.env === 'development') {
        return res.status(err.statusCode).json({
            success: false,
            error: {
                message: err.message,
                code: err.code || 'INTERNAL_ERROR',
                stack: err.stack,
            },
            meta: {
                timestamp: new Date().toISOString(),
            },
        });
    }

    if (err.isOperational) {
        return res.status(err.statusCode).json({
            success: false,
            error: {
                message: err.message,
                code: err.code || 'INTERNAL_ERROR',
            },
            meta: {
                timestamp: new Date().toISOString(),
            },
        });
    }

    return res.status(500).json({
        success: false,
        error: {
            message: 'Something went wrong',
            code: 'INTERNAL_ERROR',
        },
        meta: {
            timestamp: new Date().toISOString(),
        },
    });
};

module.exports = {
    AppError,
    errorHandler,
};

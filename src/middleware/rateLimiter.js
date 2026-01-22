const rateLimit = require('express-rate-limit');
const config = require('../config');

const isTest = config.env === 'test';

const standardLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: isTest ? 10000 : config.rateLimit.maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests, please try again later',
        },
    },
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 10000 : 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            code: 'RATE_LIMITED',
            message: 'Too many login attempts, please try again later',
        },
    },
});

const registrationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: isTest ? 10000 : 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            code: 'RATE_LIMITED',
            message: 'Too many registration attempts, please try again later',
        },
    },
});

const refreshTokenLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: isTest ? 10000 : 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            code: 'RATE_LIMITED',
            message: 'Too many refresh token requests, please try again later',
        },
    },
});

module.exports = {
    standardLimiter,
    authLimiter,
    registrationLimiter,
    refreshTokenLimiter,
};

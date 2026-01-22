require('dotenv').config();

const config = {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT, 10) || 3000,
    host: process.env.HOST || 'localhost',

    database: {
        path: process.env.DATABASE_PATH || './data/auth.db',
    },

    jwt: {
        accessSecret: process.env.JWT_ACCESS_SECRET,
        refreshSecret: process.env.JWT_REFRESH_SECRET,
        accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
        refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
    },

    encryption: {
        key: process.env.ENCRYPTION_KEY,
    },

    bcrypt: {
        saltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12,
    },

    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
        maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
    },

    cors: {
        origins: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    },
};

const validateConfig = () => {
    const required = ['jwt.accessSecret', 'jwt.refreshSecret', 'encryption.key'];

    for (const key of required) {
        const value = key.split('.').reduce((obj, k) => obj?.[k], config);
        if (!value) {
            throw new Error(`Missing required config: ${key}`);
        }
    }

    if (config.encryption.key.length !== 64) {
        throw new Error('ENCRYPTION_KEY must be 32 bytes (64 hex characters)');
    }
};

validateConfig();

module.exports = config;

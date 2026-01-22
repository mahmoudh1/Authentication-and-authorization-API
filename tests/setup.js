const path = require('path');
const fs = require('fs');

// Set test environment variables before loading config
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.HOST = 'localhost';
process.env.DATABASE_PATH = './data/test.db';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-for-jwt-tokens-32chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-jwt-tokens-32chars';
process.env.JWT_ACCESS_EXPIRY = '15m';
process.env.JWT_REFRESH_EXPIRY = '7d';
process.env.ENCRYPTION_KEY = 'a'.repeat(64);
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX_REQUESTS = '1000';
process.env.ALLOWED_ORIGINS = 'http://localhost:3000';

const { initializeDatabase, closeDatabase, getDatabase } = require('../src/database/db');

beforeAll(() => {
    const testDbPath = path.resolve(process.env.DATABASE_PATH);
    const testDbDir = path.dirname(testDbPath);

    if (!fs.existsSync(testDbDir)) {
        fs.mkdirSync(testDbDir, { recursive: true });
    }

    if (fs.existsSync(testDbPath)) {
        fs.unlinkSync(testDbPath);
    }

    initializeDatabase();
});

beforeEach(() => {
    const db = getDatabase();
    db.exec('DELETE FROM refresh_tokens');
    db.exec('DELETE FROM user_roles');
    db.exec('DELETE FROM users');
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('users', 'refresh_tokens', 'user_roles')");
});

afterAll(() => {
    closeDatabase();

    const testDbPath = path.resolve(process.env.DATABASE_PATH);
    if (fs.existsSync(testDbPath)) {
        fs.unlinkSync(testDbPath);
    }
});

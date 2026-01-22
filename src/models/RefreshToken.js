const { getDatabase } = require('../database/db');

class RefreshToken {
    static findById(id) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM refresh_tokens WHERE id = ?').get(id);
    }

    static findByToken(token) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM refresh_tokens WHERE token = ?').get(token);
    }

    static findByUserId(userId) {
        const db = getDatabase();
        return db
            .prepare('SELECT * FROM refresh_tokens WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC')
            .all(userId);
    }

    static create(tokenData) {
        const db = getDatabase();
        const { userId, token, tokenFamily, expiresAt, deviceInfo, ipAddress } = tokenData;

        const stmt = db.prepare(`
            INSERT INTO refresh_tokens (user_id, token, token_family, expires_at, device_info, ip_address)
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(userId, token, tokenFamily, expiresAt, deviceInfo || null, ipAddress || null);
        return this.findById(result.lastInsertRowid);
    }

    static revoke(id, reason = 'logout') {
        const db = getDatabase();
        return db
            .prepare(
                `
            UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP, revoke_reason = ?
            WHERE id = ?
        `
            )
            .run(reason, id);
    }

    static revokeByToken(token, reason = 'logout') {
        const db = getDatabase();
        return db
            .prepare(
                `
            UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP, revoke_reason = ?
            WHERE token = ?
        `
            )
            .run(reason, token);
    }

    static revokeByFamily(tokenFamily, reason = 'suspicious') {
        const db = getDatabase();
        return db
            .prepare(
                `
            UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP, revoke_reason = ?
            WHERE token_family = ? AND revoked_at IS NULL
        `
            )
            .run(reason, tokenFamily);
    }

    static revokeAllForUser(userId, reason = 'logout_all') {
        const db = getDatabase();
        return db
            .prepare(
                `
            UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP, revoke_reason = ?
            WHERE user_id = ? AND revoked_at IS NULL
        `
            )
            .run(reason, userId);
    }

    static isValid(token) {
        const db = getDatabase();
        const now = new Date().toISOString();
        const result = db
            .prepare(
                `
            SELECT 1 FROM refresh_tokens
            WHERE token = ? AND revoked_at IS NULL AND expires_at > ?
        `
            )
            .get(token, now);
        return !!result;
    }

    static cleanupExpired() {
        const db = getDatabase();
        const now = new Date().toISOString();
        return db
            .prepare(
                `
            DELETE FROM refresh_tokens WHERE expires_at < ?
        `
            )
            .run(now);
    }
}

module.exports = RefreshToken;

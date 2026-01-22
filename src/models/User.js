const { getDatabase } = require('../database/db');

class User {
    static findById(id) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    }

    static findByEmail(email) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    }

    static findAll(options = {}) {
        const db = getDatabase();
        const { page = 1, limit = 20, isActive } = options;
        const offset = (page - 1) * limit;

        let query = 'SELECT id, email, first_name, last_name, is_active, created_at, updated_at FROM users';
        const params = [];

        if (isActive !== undefined) {
            query += ' WHERE is_active = ?';
            params.push(isActive ? 1 : 0);
        }

        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const users = db.prepare(query).all(...params);

        let countQuery = 'SELECT COUNT(*) as total FROM users';
        if (isActive !== undefined) {
            countQuery += ' WHERE is_active = ?';
        }
        const { total } = db
            .prepare(countQuery)
            .get(...(isActive !== undefined ? [isActive ? 1 : 0] : []));

        return { users, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    static create(userData) {
        const db = getDatabase();
        const { email, password, firstName, lastName, phoneEncrypted, encryptionIv } = userData;

        const stmt = db.prepare(`
            INSERT INTO users (email, password, first_name, last_name, phone_encrypted, encryption_iv)
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(email, password, firstName, lastName, phoneEncrypted || null, encryptionIv || null);
        return this.findById(result.lastInsertRowid);
    }

    static update(id, userData) {
        const db = getDatabase();
        const fields = [];
        const values = [];

        const allowedFields = {
            first_name: 'firstName',
            last_name: 'lastName',
            phone_encrypted: 'phoneEncrypted',
            encryption_iv: 'encryptionIv',
            is_active: 'isActive',
            email_verified_at: 'emailVerifiedAt',
            last_login_at: 'lastLoginAt',
            password_changed_at: 'passwordChangedAt',
            failed_login_attempts: 'failedLoginAttempts',
            locked_until: 'lockedUntil',
            password: 'password',
        };

        for (const [dbField, jsField] of Object.entries(allowedFields)) {
            if (userData[jsField] !== undefined) {
                fields.push(`${dbField} = ?`);
                values.push(userData[jsField]);
            }
        }

        if (fields.length === 0) return this.findById(id);

        fields.push('updated_at = CURRENT_TIMESTAMP');
        values.push(id);

        const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
        db.prepare(query).run(...values);

        return this.findById(id);
    }

    static delete(id) {
        const db = getDatabase();
        return db.prepare('DELETE FROM users WHERE id = ?').run(id);
    }

    static getRoles(userId) {
        const db = getDatabase();
        return db
            .prepare(
                `
            SELECT r.* FROM roles r
            INNER JOIN user_roles ur ON r.id = ur.role_id
            WHERE ur.user_id = ?
        `
            )
            .all(userId);
    }

    static getPermissions(userId) {
        const db = getDatabase();
        return db
            .prepare(
                `
            SELECT DISTINCT p.* FROM permissions p
            INNER JOIN role_permissions rp ON p.id = rp.permission_id
            INNER JOIN user_roles ur ON rp.role_id = ur.role_id
            WHERE ur.user_id = ?
        `
            )
            .all(userId);
    }

    static hasRole(userId, roleName) {
        const db = getDatabase();
        const result = db
            .prepare(
                `
            SELECT 1 FROM user_roles ur
            INNER JOIN roles r ON ur.role_id = r.id
            WHERE ur.user_id = ? AND r.name = ?
        `
            )
            .get(userId, roleName);
        return !!result;
    }

    static hasPermission(userId, permissionName) {
        const db = getDatabase();
        const result = db
            .prepare(
                `
            SELECT 1 FROM permissions p
            INNER JOIN role_permissions rp ON p.id = rp.permission_id
            INNER JOIN user_roles ur ON rp.role_id = ur.role_id
            WHERE ur.user_id = ? AND p.name = ?
        `
            )
            .get(userId, permissionName);
        return !!result;
    }

    static assignRole(userId, roleId, assignedBy = null) {
        const db = getDatabase();
        const stmt = db.prepare(`
            INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by)
            VALUES (?, ?, ?)
        `);
        return stmt.run(userId, roleId, assignedBy);
    }

    static removeRole(userId, roleId) {
        const db = getDatabase();
        return db.prepare('DELETE FROM user_roles WHERE user_id = ? AND role_id = ?').run(userId, roleId);
    }

    static incrementFailedAttempts(userId) {
        const db = getDatabase();
        return db
            .prepare(
                `
            UPDATE users SET failed_login_attempts = failed_login_attempts + 1, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `
            )
            .run(userId);
    }

    static resetFailedAttempts(userId) {
        const db = getDatabase();
        return db
            .prepare(
                `
            UPDATE users SET failed_login_attempts = 0, locked_until = NULL,
            last_login_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `
            )
            .run(userId);
    }

    static lockAccount(userId, lockUntil) {
        const db = getDatabase();
        return db.prepare('UPDATE users SET locked_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(lockUntil, userId);
    }
}

module.exports = User;

const { getDatabase } = require('../database/db');

class Role {
    static findById(id) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM roles WHERE id = ?').get(id);
    }

    static findByName(name) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM roles WHERE name = ?').get(name);
    }

    static findAll() {
        const db = getDatabase();
        return db.prepare('SELECT * FROM roles ORDER BY name').all();
    }

    static create(roleData) {
        const db = getDatabase();
        const { name, description, isSystemRole = false } = roleData;

        const stmt = db.prepare(`
            INSERT INTO roles (name, description, is_system_role)
            VALUES (?, ?, ?)
        `);

        const result = stmt.run(name, description || null, isSystemRole ? 1 : 0);
        return this.findById(result.lastInsertRowid);
    }

    static update(id, roleData) {
        const db = getDatabase();
        const fields = [];
        const values = [];

        if (roleData.name !== undefined) {
            fields.push('name = ?');
            values.push(roleData.name);
        }

        if (roleData.description !== undefined) {
            fields.push('description = ?');
            values.push(roleData.description);
        }

        if (fields.length === 0) return this.findById(id);

        fields.push('updated_at = CURRENT_TIMESTAMP');
        values.push(id);

        const query = `UPDATE roles SET ${fields.join(', ')} WHERE id = ? AND is_system_role = 0`;
        db.prepare(query).run(...values);

        return this.findById(id);
    }

    static delete(id) {
        const db = getDatabase();
        return db.prepare('DELETE FROM roles WHERE id = ? AND is_system_role = 0').run(id);
    }

    static getPermissions(roleId) {
        const db = getDatabase();
        return db
            .prepare(
                `
            SELECT p.* FROM permissions p
            INNER JOIN role_permissions rp ON p.id = rp.permission_id
            WHERE rp.role_id = ?
        `
            )
            .all(roleId);
    }

    static addPermission(roleId, permissionId) {
        const db = getDatabase();
        const stmt = db.prepare(`
            INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
            VALUES (?, ?)
        `);
        return stmt.run(roleId, permissionId);
    }

    static removePermission(roleId, permissionId) {
        const db = getDatabase();
        return db.prepare('DELETE FROM role_permissions WHERE role_id = ? AND permission_id = ?').run(roleId, permissionId);
    }

    static getUsers(roleId) {
        const db = getDatabase();
        return db
            .prepare(
                `
            SELECT u.id, u.email, u.first_name, u.last_name, u.is_active FROM users u
            INNER JOIN user_roles ur ON u.id = ur.user_id
            WHERE ur.role_id = ?
        `
            )
            .all(roleId);
    }
}

module.exports = Role;

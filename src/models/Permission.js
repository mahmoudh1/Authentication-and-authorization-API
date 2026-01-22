const { getDatabase } = require('../database/db');

class Permission {
    static findById(id) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM permissions WHERE id = ?').get(id);
    }

    static findByName(name) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM permissions WHERE name = ?').get(name);
    }

    static findAll() {
        const db = getDatabase();
        return db.prepare('SELECT * FROM permissions ORDER BY resource, action').all();
    }

    static findByResource(resource) {
        const db = getDatabase();
        return db.prepare('SELECT * FROM permissions WHERE resource = ?').all(resource);
    }

    static create(permissionData) {
        const db = getDatabase();
        const { name, resource, action, description } = permissionData;

        const stmt = db.prepare(`
            INSERT INTO permissions (name, resource, action, description)
            VALUES (?, ?, ?, ?)
        `);

        const result = stmt.run(name, resource, action, description || null);
        return this.findById(result.lastInsertRowid);
    }

    static delete(id) {
        const db = getDatabase();
        return db.prepare('DELETE FROM permissions WHERE id = ?').run(id);
    }
}

module.exports = Permission;

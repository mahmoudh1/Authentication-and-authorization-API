const Database = require('better-sqlite3');
const path = require('path');
const config = require('../config');

let db;

const getDatabase = () => {
    if (!db) {
        const dbPath = path.resolve(config.database.path);
        db = new Database(dbPath);
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
    }
    return db;
};

const initializeDatabase = () => {
    const db = getDatabase();

    // Create users table
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email VARCHAR(255) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            first_name VARCHAR(100) NOT NULL,
            last_name VARCHAR(100) NOT NULL,
            phone_encrypted TEXT,
            encryption_iv TEXT,
            is_active INTEGER DEFAULT 1,
            email_verified_at DATETIME,
            last_login_at DATETIME,
            password_changed_at DATETIME,
            failed_login_attempts INTEGER DEFAULT 0,
            locked_until DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Create roles table
    db.exec(`
        CREATE TABLE IF NOT EXISTS roles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(50) NOT NULL UNIQUE,
            description TEXT,
            is_system_role INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Create permissions table
    db.exec(`
        CREATE TABLE IF NOT EXISTS permissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(100) NOT NULL UNIQUE,
            resource VARCHAR(50) NOT NULL,
            action VARCHAR(50) NOT NULL,
            description TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Create user_roles junction table
    db.exec(`
        CREATE TABLE IF NOT EXISTS user_roles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            role_id INTEGER NOT NULL,
            assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            assigned_by INTEGER,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
            FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
            UNIQUE(user_id, role_id)
        )
    `);

    // Create role_permissions junction table
    db.exec(`
        CREATE TABLE IF NOT EXISTS role_permissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role_id INTEGER NOT NULL,
            permission_id INTEGER NOT NULL,
            granted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
            FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
            UNIQUE(role_id, permission_id)
        )
    `);

    // Create refresh_tokens table
    db.exec(`
        CREATE TABLE IF NOT EXISTS refresh_tokens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token VARCHAR(255) NOT NULL UNIQUE,
            token_family VARCHAR(255),
            expires_at DATETIME NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            revoked_at DATETIME,
            revoke_reason VARCHAR(50),
            device_info TEXT,
            ip_address VARCHAR(45),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // Create indexes
    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
        CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);
        CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role_id);
        CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
        CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);
        CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
        CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family ON refresh_tokens(token_family);
        CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON refresh_tokens(expires_at);
        CREATE INDEX IF NOT EXISTS idx_permissions_resource ON permissions(resource);
    `);

    // Seed default roles
    const insertRole = db.prepare(`
        INSERT OR IGNORE INTO roles (name, description, is_system_role) VALUES (?, ?, ?)
    `);

    const defaultRoles = [
        ['admin', 'Full system access', 1],
        ['moderator', 'Content moderation access', 1],
        ['user', 'Standard user access', 1],
        ['guest', 'Limited read-only access', 1],
    ];

    for (const role of defaultRoles) {
        insertRole.run(...role);
    }

    // Seed default permissions
    const insertPermission = db.prepare(`
        INSERT OR IGNORE INTO permissions (name, resource, action, description) VALUES (?, ?, ?, ?)
    `);

    const defaultPermissions = [
        ['users:create', 'users', 'create', 'Create new users'],
        ['users:read', 'users', 'read', 'View user information'],
        ['users:update', 'users', 'update', 'Update user information'],
        ['users:delete', 'users', 'delete', 'Delete users'],
        ['users:read_own', 'users', 'read_own', 'View own profile'],
        ['users:update_own', 'users', 'update_own', 'Update own profile'],
        ['roles:read', 'roles', 'read', 'View roles'],
        ['roles:manage', 'roles', 'manage', 'Manage roles and permissions'],
    ];

    for (const permission of defaultPermissions) {
        insertPermission.run(...permission);
    }

    // Assign permissions to roles
    const assignPermissionToRole = db.prepare(`
        INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
        SELECT r.id, p.id FROM roles r, permissions p WHERE r.name = ? AND p.name = ?
    `);

    // Admin gets all permissions
    const allPermissions = defaultPermissions.map((p) => p[0]);
    for (const perm of allPermissions) {
        assignPermissionToRole.run('admin', perm);
    }

    // Moderator permissions
    const moderatorPermissions = ['users:read', 'users:read_own', 'users:update_own', 'roles:read'];
    for (const perm of moderatorPermissions) {
        assignPermissionToRole.run('moderator', perm);
    }

    // User permissions
    const userPermissions = ['users:read_own', 'users:update_own'];
    for (const perm of userPermissions) {
        assignPermissionToRole.run('user', perm);
    }

    // Guest permissions
    assignPermissionToRole.run('guest', 'users:read_own');

    console.log('Database initialized successfully');
};

const closeDatabase = () => {
    if (db) {
        db.close();
        db = null;
    }
};

module.exports = {
    getDatabase,
    initializeDatabase,
    closeDatabase,
};

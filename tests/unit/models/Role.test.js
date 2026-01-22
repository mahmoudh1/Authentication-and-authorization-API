const Role = require('../../../src/models/Role');
const Permission = require('../../../src/models/Permission');

describe('Role Model', () => {
    describe('findById', () => {
        it('should find role by id', () => {
            const adminRole = Role.findByName('admin');
            const found = Role.findById(adminRole.id);

            expect(found).toBeDefined();
            expect(found.name).toBe('admin');
        });

        it('should return undefined for non-existent id', () => {
            const found = Role.findById(99999);
            expect(found).toBeUndefined();
        });
    });

    describe('findByName', () => {
        it('should find role by name', () => {
            const role = Role.findByName('admin');

            expect(role).toBeDefined();
            expect(role.name).toBe('admin');
            expect(role.is_system_role).toBe(1);
        });

        it('should return undefined for non-existent name', () => {
            const role = Role.findByName('nonexistent');
            expect(role).toBeUndefined();
        });
    });

    describe('findAll', () => {
        it('should return all roles', () => {
            const roles = Role.findAll();

            expect(roles.length).toBeGreaterThanOrEqual(4);
            expect(roles.some((r) => r.name === 'admin')).toBe(true);
            expect(roles.some((r) => r.name === 'user')).toBe(true);
            expect(roles.some((r) => r.name === 'moderator')).toBe(true);
            expect(roles.some((r) => r.name === 'guest')).toBe(true);
        });

        it('should be ordered by name', () => {
            const roles = Role.findAll();
            const names = roles.map((r) => r.name);
            const sorted = [...names].sort();

            expect(names).toEqual(sorted);
        });
    });

    describe('create', () => {
        it('should create a new role', () => {
            const role = Role.create({
                name: 'custom_role',
                description: 'A custom role',
            });

            expect(role).toBeDefined();
            expect(role.id).toBeDefined();
            expect(role.name).toBe('custom_role');
            expect(role.description).toBe('A custom role');
            expect(role.is_system_role).toBe(0);
        });

        it('should create role without description', () => {
            const role = Role.create({
                name: 'no_desc_role',
            });

            expect(role.description).toBeNull();
        });

        it('should throw error for duplicate name', () => {
            expect(() => {
                Role.create({ name: 'admin' });
            }).toThrow();
        });
    });

    describe('update', () => {
        it('should update non-system role', () => {
            const role = Role.create({
                name: 'updatable_role',
                description: 'Original',
            });

            const updated = Role.update(role.id, {
                name: 'updated_role',
                description: 'Updated description',
            });

            expect(updated.name).toBe('updated_role');
            expect(updated.description).toBe('Updated description');
        });

        it('should not update system role', () => {
            const adminRole = Role.findByName('admin');
            const original = { ...adminRole };

            Role.update(adminRole.id, {
                name: 'hacked_admin',
            });

            const stillAdmin = Role.findById(adminRole.id);
            expect(stillAdmin.name).toBe(original.name);
        });

        it('should return role if no fields provided', () => {
            const role = Role.create({ name: 'empty_update_role' });
            const updated = Role.update(role.id, {});

            expect(updated.name).toBe('empty_update_role');
        });
    });

    describe('delete', () => {
        it('should delete non-system role', () => {
            const role = Role.create({ name: 'deletable_role' });
            const result = Role.delete(role.id);

            expect(result.changes).toBe(1);
            expect(Role.findById(role.id)).toBeUndefined();
        });

        it('should not delete system role', () => {
            const adminRole = Role.findByName('admin');
            const result = Role.delete(adminRole.id);

            expect(result.changes).toBe(0);
            expect(Role.findById(adminRole.id)).toBeDefined();
        });
    });

    describe('permission management', () => {
        it('should get role permissions', () => {
            const adminRole = Role.findByName('admin');
            const permissions = Role.getPermissions(adminRole.id);

            expect(permissions.length).toBeGreaterThan(0);
        });

        it('should add permission to role', () => {
            const role = Role.create({ name: 'perm_test_role' });
            const permission = Permission.findByName('users:create');

            Role.addPermission(role.id, permission.id);
            const permissions = Role.getPermissions(role.id);

            expect(permissions.some((p) => p.name === 'users:create')).toBe(true);
        });

        it('should not duplicate permission', () => {
            const role = Role.create({ name: 'dup_perm_role' });
            const permission = Permission.findByName('users:create');

            Role.addPermission(role.id, permission.id);
            Role.addPermission(role.id, permission.id);

            const permissions = Role.getPermissions(role.id);
            const usersCreateCount = permissions.filter((p) => p.name === 'users:create').length;

            expect(usersCreateCount).toBe(1);
        });

        it('should remove permission from role', () => {
            const role = Role.create({ name: 'remove_perm_role' });
            const permission = Permission.findByName('users:create');

            Role.addPermission(role.id, permission.id);
            Role.removePermission(role.id, permission.id);

            const permissions = Role.getPermissions(role.id);
            expect(permissions.some((p) => p.name === 'users:create')).toBe(false);
        });
    });

    describe('getUsers', () => {
        it('should return empty array for role with no users', () => {
            const role = Role.create({ name: 'no_users_role' });
            const users = Role.getUsers(role.id);

            expect(users).toEqual([]);
        });
    });
});

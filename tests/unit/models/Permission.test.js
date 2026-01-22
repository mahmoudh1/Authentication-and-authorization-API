const Permission = require('../../../src/models/Permission');

describe('Permission Model', () => {
    describe('findById', () => {
        it('should find permission by id', () => {
            const allPermissions = Permission.findAll();
            const firstPerm = allPermissions[0];

            const found = Permission.findById(firstPerm.id);

            expect(found).toBeDefined();
            expect(found.id).toBe(firstPerm.id);
        });

        it('should return undefined for non-existent id', () => {
            const found = Permission.findById(99999);
            expect(found).toBeUndefined();
        });
    });

    describe('findByName', () => {
        it('should find permission by name', () => {
            const permission = Permission.findByName('users:create');

            expect(permission).toBeDefined();
            expect(permission.name).toBe('users:create');
            expect(permission.resource).toBe('users');
            expect(permission.action).toBe('create');
        });

        it('should return undefined for non-existent name', () => {
            const permission = Permission.findByName('nonexistent:permission');
            expect(permission).toBeUndefined();
        });
    });

    describe('findAll', () => {
        it('should return all permissions', () => {
            const permissions = Permission.findAll();

            expect(permissions.length).toBeGreaterThanOrEqual(8);
        });

        it('should include expected permissions', () => {
            const permissions = Permission.findAll();
            const names = permissions.map((p) => p.name);

            expect(names).toContain('users:create');
            expect(names).toContain('users:read');
            expect(names).toContain('users:update');
            expect(names).toContain('users:delete');
            expect(names).toContain('users:read_own');
            expect(names).toContain('users:update_own');
            expect(names).toContain('roles:read');
            expect(names).toContain('roles:manage');
        });

        it('should be ordered by resource and action', () => {
            const permissions = Permission.findAll();

            for (let i = 1; i < permissions.length; i++) {
                const prev = permissions[i - 1];
                const curr = permissions[i];

                if (prev.resource === curr.resource) {
                    expect(prev.action <= curr.action).toBe(true);
                }
            }
        });
    });

    describe('findByResource', () => {
        it('should find permissions by resource', () => {
            const userPermissions = Permission.findByResource('users');

            expect(userPermissions.length).toBeGreaterThan(0);
            userPermissions.forEach((p) => {
                expect(p.resource).toBe('users');
            });
        });

        it('should return empty array for non-existent resource', () => {
            const permissions = Permission.findByResource('nonexistent');
            expect(permissions).toEqual([]);
        });
    });

    describe('create', () => {
        it('should create a new permission', () => {
            const permission = Permission.create({
                name: 'posts:create',
                resource: 'posts',
                action: 'create',
                description: 'Create new posts',
            });

            expect(permission).toBeDefined();
            expect(permission.id).toBeDefined();
            expect(permission.name).toBe('posts:create');
            expect(permission.resource).toBe('posts');
            expect(permission.action).toBe('create');
            expect(permission.description).toBe('Create new posts');
        });

        it('should create permission without description', () => {
            const permission = Permission.create({
                name: 'posts:read',
                resource: 'posts',
                action: 'read',
            });

            expect(permission.description).toBeNull();
        });

        it('should throw error for duplicate name', () => {
            expect(() => {
                Permission.create({
                    name: 'users:create',
                    resource: 'users',
                    action: 'create',
                });
            }).toThrow();
        });
    });

    describe('delete', () => {
        it('should delete permission', () => {
            const permission = Permission.create({
                name: 'temp:delete',
                resource: 'temp',
                action: 'delete',
            });

            const result = Permission.delete(permission.id);

            expect(result.changes).toBe(1);
            expect(Permission.findById(permission.id)).toBeUndefined();
        });

        it('should return 0 changes for non-existent permission', () => {
            const result = Permission.delete(99999);
            expect(result.changes).toBe(0);
        });
    });

    describe('permission structure', () => {
        it('should have correct structure for all permissions', () => {
            const permissions = Permission.findAll();

            permissions.forEach((p) => {
                expect(p).toHaveProperty('id');
                expect(p).toHaveProperty('name');
                expect(p).toHaveProperty('resource');
                expect(p).toHaveProperty('action');
                expect(p).toHaveProperty('created_at');
            });
        });

        it('should follow naming convention resource:action', () => {
            const permissions = Permission.findAll();

            permissions.forEach((p) => {
                expect(p.name).toBe(`${p.resource}:${p.action}`);
            });
        });
    });
});

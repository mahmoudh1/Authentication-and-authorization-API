const roleService = require('../../../src/services/roleService');
const Role = require('../../../src/models/Role');
const Permission = require('../../../src/models/Permission');

describe('Role Service', () => {
    describe('getAllRoles', () => {
        it('should return all roles', () => {
            const roles = roleService.getAllRoles();

            expect(roles.length).toBeGreaterThanOrEqual(4);
            expect(roles.some((r) => r.name === 'admin')).toBe(true);
            expect(roles.some((r) => r.name === 'user')).toBe(true);
        });
    });

    describe('getRoleById', () => {
        it('should return role with permissions', () => {
            const adminRole = Role.findByName('admin');
            const role = roleService.getRoleById(adminRole.id);

            expect(role.id).toBe(adminRole.id);
            expect(role.name).toBe('admin');
            expect(role.permissions).toBeDefined();
            expect(role.permissions.length).toBeGreaterThan(0);
        });

        it('should throw error for non-existent role', () => {
            expect(() => {
                roleService.getRoleById(99999);
            }).toThrow('Role not found');
        });
    });

    describe('createRole', () => {
        it('should create new role', () => {
            const role = roleService.createRole({
                name: 'new_role',
                description: 'A new role',
            });

            expect(role.id).toBeDefined();
            expect(role.name).toBe('new_role');
            expect(role.description).toBe('A new role');
        });

        it('should throw error for duplicate name', () => {
            expect(() => {
                roleService.createRole({ name: 'admin' });
            }).toThrow('Role already exists');
        });
    });

    describe('updateRole', () => {
        it('should update non-system role', () => {
            const role = Role.create({ name: 'update_test_role' });

            const updated = roleService.updateRole(role.id, {
                name: 'updated_test_role',
                description: 'Updated',
            });

            expect(updated.name).toBe('updated_test_role');
            expect(updated.description).toBe('Updated');
        });

        it('should throw error for non-existent role', () => {
            expect(() => {
                roleService.updateRole(99999, { name: 'test' });
            }).toThrow('Role not found');
        });

        it('should throw error for system role', () => {
            const adminRole = Role.findByName('admin');

            expect(() => {
                roleService.updateRole(adminRole.id, { name: 'hacked' });
            }).toThrow('Cannot modify system role');
        });
    });

    describe('deleteRole', () => {
        it('should delete non-system role', () => {
            const role = Role.create({ name: 'delete_test_role' });

            roleService.deleteRole(role.id);

            expect(Role.findById(role.id)).toBeUndefined();
        });

        it('should throw error for non-existent role', () => {
            expect(() => {
                roleService.deleteRole(99999);
            }).toThrow('Role not found');
        });

        it('should throw error for system role', () => {
            const adminRole = Role.findByName('admin');

            expect(() => {
                roleService.deleteRole(adminRole.id);
            }).toThrow('Cannot delete system role');
        });
    });

    describe('getRolePermissions', () => {
        it('should return role permissions', () => {
            const adminRole = Role.findByName('admin');
            const permissions = roleService.getRolePermissions(adminRole.id);

            expect(permissions.length).toBeGreaterThan(0);
        });

        it('should throw error for non-existent role', () => {
            expect(() => {
                roleService.getRolePermissions(99999);
            }).toThrow('Role not found');
        });
    });

    describe('addPermissionToRole', () => {
        it('should add permission to role', () => {
            const role = Role.create({ name: 'perm_add_test' });
            const permission = Permission.findByName('users:create');

            const permissions = roleService.addPermissionToRole(role.id, permission.id);

            expect(permissions.some((p) => p.name === 'users:create')).toBe(true);
        });

        it('should throw error for non-existent role', () => {
            const permission = Permission.findByName('users:create');

            expect(() => {
                roleService.addPermissionToRole(99999, permission.id);
            }).toThrow('Role not found');
        });

        it('should throw error for non-existent permission', () => {
            const role = Role.create({ name: 'perm_add_test2' });

            expect(() => {
                roleService.addPermissionToRole(role.id, 99999);
            }).toThrow('Permission not found');
        });
    });

    describe('removePermissionFromRole', () => {
        it('should remove permission from role', () => {
            const role = Role.create({ name: 'perm_remove_test' });
            const permission = Permission.findByName('users:create');

            Role.addPermission(role.id, permission.id);
            const permissions = roleService.removePermissionFromRole(role.id, permission.id);

            expect(permissions.some((p) => p.name === 'users:create')).toBe(false);
        });

        it('should throw error for non-existent role', () => {
            expect(() => {
                roleService.removePermissionFromRole(99999, 1);
            }).toThrow('Role not found');
        });
    });

    describe('getAllPermissions', () => {
        it('should return all permissions', () => {
            const permissions = roleService.getAllPermissions();

            expect(permissions.length).toBeGreaterThan(0);
            expect(permissions.some((p) => p.name === 'users:create')).toBe(true);
            expect(permissions.some((p) => p.name === 'users:read')).toBe(true);
        });
    });
});

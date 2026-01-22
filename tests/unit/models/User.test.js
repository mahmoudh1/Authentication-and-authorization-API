const User = require('../../../src/models/User');
const Role = require('../../../src/models/Role');
const { hashPassword } = require('../../../src/utils/passwordUtils');

describe('User Model', () => {
    let testUser;

    beforeEach(async () => {
        const hashedPassword = await hashPassword('TestPassword123!');
        testUser = User.create({
            email: 'test@example.com',
            password: hashedPassword,
            firstName: 'John',
            lastName: 'Doe',
        });
    });

    describe('create', () => {
        it('should create a new user', async () => {
            const hashedPassword = await hashPassword('Password123!');
            const user = User.create({
                email: 'newuser@example.com',
                password: hashedPassword,
                firstName: 'Jane',
                lastName: 'Smith',
            });

            expect(user).toBeDefined();
            expect(user.id).toBeDefined();
            expect(user.email).toBe('newuser@example.com');
            expect(user.first_name).toBe('Jane');
            expect(user.last_name).toBe('Smith');
            expect(user.is_active).toBe(1);
        });

        it('should create user with encrypted phone', async () => {
            const hashedPassword = await hashPassword('Password123!');
            const user = User.create({
                email: 'phone@example.com',
                password: hashedPassword,
                firstName: 'Phone',
                lastName: 'User',
                phoneEncrypted: '{"data":"encrypted"}',
                encryptionIv: 'iv123',
            });

            expect(user.phone_encrypted).toBe('{"data":"encrypted"}');
            expect(user.encryption_iv).toBe('iv123');
        });

        it('should throw error for duplicate email', async () => {
            const hashedPassword = await hashPassword('Password123!');

            expect(() => {
                User.create({
                    email: 'test@example.com',
                    password: hashedPassword,
                    firstName: 'Duplicate',
                    lastName: 'User',
                });
            }).toThrow();
        });
    });

    describe('findById', () => {
        it('should find user by id', () => {
            const found = User.findById(testUser.id);

            expect(found).toBeDefined();
            expect(found.id).toBe(testUser.id);
            expect(found.email).toBe('test@example.com');
        });

        it('should return undefined for non-existent id', () => {
            const found = User.findById(99999);
            expect(found).toBeUndefined();
        });
    });

    describe('findByEmail', () => {
        it('should find user by email', () => {
            const found = User.findByEmail('test@example.com');

            expect(found).toBeDefined();
            expect(found.email).toBe('test@example.com');
        });

        it('should return undefined for non-existent email', () => {
            const found = User.findByEmail('nonexistent@example.com');
            expect(found).toBeUndefined();
        });

        it('should be case sensitive', () => {
            const found = User.findByEmail('TEST@EXAMPLE.COM');
            expect(found).toBeUndefined();
        });
    });

    describe('findAll', () => {
        it('should return paginated users', async () => {
            const hashedPassword = await hashPassword('Password123!');
            User.create({
                email: 'user2@example.com',
                password: hashedPassword,
                firstName: 'User',
                lastName: 'Two',
            });

            const result = User.findAll({ page: 1, limit: 10 });

            expect(result.users).toBeDefined();
            expect(result.users.length).toBe(2);
            expect(result.total).toBe(2);
            expect(result.page).toBe(1);
            expect(result.limit).toBe(10);
            expect(result.totalPages).toBe(1);
        });

        it('should filter by isActive', () => {
            User.update(testUser.id, { isActive: 0 });

            const activeUsers = User.findAll({ isActive: true });
            const inactiveUsers = User.findAll({ isActive: false });

            expect(activeUsers.users.length).toBe(0);
            expect(inactiveUsers.users.length).toBe(1);
        });

        it('should paginate correctly', async () => {
            const hashedPassword = await hashPassword('Password123!');
            for (let i = 0; i < 5; i++) {
                User.create({
                    email: `user${i}@example.com`,
                    password: hashedPassword,
                    firstName: `User${i}`,
                    lastName: 'Test',
                });
            }

            const page1 = User.findAll({ page: 1, limit: 2 });
            const page2 = User.findAll({ page: 2, limit: 2 });

            expect(page1.users.length).toBe(2);
            expect(page2.users.length).toBe(2);
            expect(page1.totalPages).toBe(3);
        });
    });

    describe('update', () => {
        it('should update user fields', () => {
            const updated = User.update(testUser.id, {
                firstName: 'Updated',
                lastName: 'Name',
            });

            expect(updated.first_name).toBe('Updated');
            expect(updated.last_name).toBe('Name');
        });

        it('should update isActive status', () => {
            const updated = User.update(testUser.id, { isActive: 0 });
            expect(updated.is_active).toBe(0);
        });

        it('should not update if no fields provided', () => {
            const updated = User.update(testUser.id, {});
            expect(updated.first_name).toBe('John');
        });

        it('should update password', async () => {
            const newPassword = await hashPassword('NewPassword123!');
            const updated = User.update(testUser.id, { password: newPassword });

            expect(updated.password).toBe(newPassword);
        });
    });

    describe('delete', () => {
        it('should delete user', () => {
            const result = User.delete(testUser.id);
            expect(result.changes).toBe(1);

            const found = User.findById(testUser.id);
            expect(found).toBeUndefined();
        });

        it('should return 0 changes for non-existent user', () => {
            const result = User.delete(99999);
            expect(result.changes).toBe(0);
        });
    });

    describe('role management', () => {
        it('should assign role to user', () => {
            const role = Role.findByName('admin');
            User.assignRole(testUser.id, role.id);

            const roles = User.getRoles(testUser.id);
            expect(roles.some((r) => r.name === 'admin')).toBe(true);
        });

        it('should get user roles', () => {
            const adminRole = Role.findByName('admin');
            const userRole = Role.findByName('user');

            User.assignRole(testUser.id, adminRole.id);
            User.assignRole(testUser.id, userRole.id);

            const roles = User.getRoles(testUser.id);
            expect(roles.length).toBe(2);
        });

        it('should remove role from user', () => {
            const role = Role.findByName('admin');
            User.assignRole(testUser.id, role.id);
            User.removeRole(testUser.id, role.id);

            const roles = User.getRoles(testUser.id);
            expect(roles.some((r) => r.name === 'admin')).toBe(false);
        });

        it('should check if user has role', () => {
            const role = Role.findByName('admin');
            User.assignRole(testUser.id, role.id);

            expect(User.hasRole(testUser.id, 'admin')).toBe(true);
            expect(User.hasRole(testUser.id, 'moderator')).toBe(false);
        });
    });

    describe('permission management', () => {
        it('should get user permissions through roles', () => {
            const adminRole = Role.findByName('admin');
            User.assignRole(testUser.id, adminRole.id);

            const permissions = User.getPermissions(testUser.id);
            expect(permissions.length).toBeGreaterThan(0);
            expect(permissions.some((p) => p.name === 'users:create')).toBe(true);
        });

        it('should check if user has permission', () => {
            const adminRole = Role.findByName('admin');
            User.assignRole(testUser.id, adminRole.id);

            expect(User.hasPermission(testUser.id, 'users:create')).toBe(true);
            expect(User.hasPermission(testUser.id, 'nonexistent:permission')).toBe(false);
        });
    });

    describe('login attempts', () => {
        it('should increment failed login attempts', () => {
            User.incrementFailedAttempts(testUser.id);
            const updated = User.findById(testUser.id);

            expect(updated.failed_login_attempts).toBe(1);
        });

        it('should reset failed login attempts', () => {
            User.incrementFailedAttempts(testUser.id);
            User.incrementFailedAttempts(testUser.id);
            User.resetFailedAttempts(testUser.id);

            const updated = User.findById(testUser.id);
            expect(updated.failed_login_attempts).toBe(0);
            expect(updated.locked_until).toBeNull();
        });

        it('should lock account', () => {
            const lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
            User.lockAccount(testUser.id, lockUntil);

            const updated = User.findById(testUser.id);
            expect(updated.locked_until).toBe(lockUntil);
        });
    });
});

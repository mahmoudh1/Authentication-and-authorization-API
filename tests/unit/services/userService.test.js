const userService = require('../../../src/services/userService');
const User = require('../../../src/models/User');
const Role = require('../../../src/models/Role');
const { hashPassword } = require('../../../src/utils/passwordUtils');

describe('User Service', () => {
    let testUser;

    beforeEach(async () => {
        const hashedPassword = await hashPassword('TestPassword123!');
        testUser = User.create({
            email: 'servicetest@example.com',
            password: hashedPassword,
            firstName: 'Service',
            lastName: 'Test',
        });
    });

    describe('getAllUsers', () => {
        it('should return paginated users', async () => {
            const hashedPassword = await hashPassword('Password123!');
            User.create({
                email: 'user2@example.com',
                password: hashedPassword,
                firstName: 'User',
                lastName: 'Two',
            });

            const result = userService.getAllUsers({ page: 1, limit: 10 });

            expect(result.users).toBeDefined();
            expect(result.users.length).toBe(2);
            expect(result.total).toBe(2);
        });

        it('should filter by active status', () => {
            User.update(testUser.id, { isActive: 0 });

            const activeUsers = userService.getAllUsers({ isActive: true });
            const inactiveUsers = userService.getAllUsers({ isActive: false });

            expect(activeUsers.users.length).toBe(0);
            expect(inactiveUsers.users.length).toBe(1);
        });

        it('should use default pagination', () => {
            const result = userService.getAllUsers();

            expect(result.page).toBe(1);
            expect(result.limit).toBe(20);
        });
    });

    describe('getUserById', () => {
        it('should return user with roles', () => {
            const userRole = Role.findByName('user');
            User.assignRole(testUser.id, userRole.id);

            const user = userService.getUserById(testUser.id);

            expect(user.id).toBe(testUser.id);
            expect(user.email).toBe('servicetest@example.com');
            expect(user.roles).toBeDefined();
        });

        it('should decrypt phone number', async () => {
            const user = await userService.createUser({
                email: 'phonetest@example.com',
                password: 'Password123!',
                firstName: 'Phone',
                lastName: 'Test',
                phone: '+9876543210',
            });

            const found = userService.getUserById(user.id);

            expect(found.phone).toBe('+9876543210');
        });

        it('should throw error for non-existent user', () => {
            expect(() => {
                userService.getUserById(99999);
            }).toThrow('User not found');
        });
    });

    describe('createUser', () => {
        it('should create user with hashed password', async () => {
            const user = await userService.createUser({
                email: 'created@example.com',
                password: 'Password123!',
                firstName: 'Created',
                lastName: 'User',
            });

            expect(user.id).toBeDefined();
            expect(user.email).toBe('created@example.com');

            const dbUser = User.findById(user.id);
            expect(dbUser.password).not.toBe('Password123!');
            expect(dbUser.password.startsWith('$2b$')).toBe(true);
        });

        it('should encrypt phone number', async () => {
            const user = await userService.createUser({
                email: 'encrypted@example.com',
                password: 'Password123!',
                firstName: 'Encrypted',
                lastName: 'Phone',
                phone: '+1111111111',
            });

            const dbUser = User.findById(user.id);
            expect(dbUser.phone_encrypted).not.toBeNull();
            expect(dbUser.phone_encrypted).not.toBe('+1111111111');
        });

        it('should assign specified roles', async () => {
            const adminRole = Role.findByName('admin');
            const modRole = Role.findByName('moderator');

            const user = await userService.createUser({
                email: 'withroles@example.com',
                password: 'Password123!',
                firstName: 'With',
                lastName: 'Roles',
                roleIds: [adminRole.id, modRole.id],
            });

            expect(user.roles.some((r) => r.name === 'admin')).toBe(true);
            expect(user.roles.some((r) => r.name === 'moderator')).toBe(true);
        });

        it('should assign default user role if no roles specified', async () => {
            const user = await userService.createUser({
                email: 'defaultrole@example.com',
                password: 'Password123!',
                firstName: 'Default',
                lastName: 'Role',
            });

            expect(user.roles.some((r) => r.name === 'user')).toBe(true);
        });

        it('should throw error for duplicate email', async () => {
            await expect(
                userService.createUser({
                    email: 'servicetest@example.com',
                    password: 'Password123!',
                    firstName: 'Duplicate',
                    lastName: 'Email',
                })
            ).rejects.toThrow('Email already registered');
        });
    });

    describe('updateUser', () => {
        it('should update user fields', async () => {
            const updated = await userService.updateUser(testUser.id, {
                firstName: 'Updated',
                lastName: 'Name',
            });

            expect(updated.firstName).toBe('Updated');
            expect(updated.lastName).toBe('Name');
        });

        it('should update phone number with encryption', async () => {
            const updated = await userService.updateUser(testUser.id, {
                phone: '+5555555555',
            });

            expect(updated.phone).toBe('+5555555555');

            const dbUser = User.findById(testUser.id);
            expect(dbUser.phone_encrypted).not.toBe('+5555555555');
        });

        it('should clear phone number', async () => {
            await userService.updateUser(testUser.id, { phone: '+1234567890' });
            const updated = await userService.updateUser(testUser.id, { phone: null });

            expect(updated.phone).toBeNull();
        });

        it('should update password', async () => {
            const originalUser = User.findById(testUser.id);
            const originalPassword = originalUser.password;

            await userService.updateUser(testUser.id, {
                password: 'NewPassword123!',
            });

            const updatedUser = User.findById(testUser.id);
            expect(updatedUser.password).not.toBe(originalPassword);
        });

        it('should update active status', async () => {
            const updated = await userService.updateUser(testUser.id, {
                isActive: false,
            });

            expect(updated.isActive).toBe(false);
        });

        it('should throw error for non-existent user', async () => {
            await expect(userService.updateUser(99999, { firstName: 'Test' })).rejects.toThrow('User not found');
        });
    });

    describe('deleteUser', () => {
        it('should delete user', () => {
            userService.deleteUser(testUser.id);

            expect(User.findById(testUser.id)).toBeUndefined();
        });

        it('should throw error for non-existent user', () => {
            expect(() => {
                userService.deleteUser(99999);
            }).toThrow('User not found');
        });
    });

    describe('role management', () => {
        it('should get user roles', () => {
            const userRole = Role.findByName('user');
            User.assignRole(testUser.id, userRole.id);

            const roles = userService.getUserRoles(testUser.id);

            expect(roles.length).toBeGreaterThan(0);
        });

        it('should assign role to user', () => {
            const adminRole = Role.findByName('admin');

            const roles = userService.assignRoleToUser(testUser.id, adminRole.id);

            expect(roles.some((r) => r.name === 'admin')).toBe(true);
        });

        it('should remove role from user', () => {
            const userRole = Role.findByName('user');
            User.assignRole(testUser.id, userRole.id);

            const roles = userService.removeRoleFromUser(testUser.id, userRole.id);

            expect(roles.some((r) => r.name === 'user')).toBe(false);
        });

        it('should throw error assigning role to non-existent user', () => {
            const userRole = Role.findByName('user');

            expect(() => {
                userService.assignRoleToUser(99999, userRole.id);
            }).toThrow('User not found');
        });

        it('should throw error assigning non-existent role', () => {
            expect(() => {
                userService.assignRoleToUser(testUser.id, 99999);
            }).toThrow('Role not found');
        });
    });
});

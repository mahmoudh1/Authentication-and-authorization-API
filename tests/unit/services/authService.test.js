const authService = require('../../../src/services/authService');
const User = require('../../../src/models/User');
const Role = require('../../../src/models/Role');
const RefreshToken = require('../../../src/models/RefreshToken');
const { hashPassword } = require('../../../src/utils/passwordUtils');

describe('Auth Service', () => {
    describe('register', () => {
        it('should register new user successfully', async () => {
            const result = await authService.register({
                email: 'newuser@example.com',
                password: 'Password123!',
                firstName: 'New',
                lastName: 'User',
            });

            expect(result.user).toBeDefined();
            expect(result.user.email).toBe('newuser@example.com');
            expect(result.user.firstName).toBe('New');
            expect(result.user.lastName).toBe('User');
            expect(result.user.roles).toContain('user');
            expect(result.accessToken).toBeDefined();
            expect(result.refreshToken).toBeDefined();
        });

        it('should encrypt phone number', async () => {
            const result = await authService.register({
                email: 'phoneuser@example.com',
                password: 'Password123!',
                firstName: 'Phone',
                lastName: 'User',
                phone: '+1234567890',
            });

            const user = User.findById(result.user.id);
            expect(user.phone_encrypted).not.toBeNull();
            expect(user.encryption_iv).not.toBeNull();
            expect(user.phone_encrypted).not.toBe('+1234567890');
        });

        it('should throw error for duplicate email', async () => {
            await authService.register({
                email: 'duplicate@example.com',
                password: 'Password123!',
                firstName: 'First',
                lastName: 'User',
            });

            await expect(
                authService.register({
                    email: 'duplicate@example.com',
                    password: 'Password123!',
                    firstName: 'Second',
                    lastName: 'User',
                })
            ).rejects.toThrow();
        });

        it('should assign default user role', async () => {
            const result = await authService.register({
                email: 'roletest@example.com',
                password: 'Password123!',
                firstName: 'Role',
                lastName: 'Test',
            });

            expect(result.user.roles).toContain('user');
        });
    });

    describe('login', () => {
        beforeEach(async () => {
            await authService.register({
                email: 'logintest@example.com',
                password: 'Password123!',
                firstName: 'Login',
                lastName: 'Test',
            });
        });

        it('should login with valid credentials', async () => {
            const result = await authService.login('logintest@example.com', 'Password123!');

            expect(result.user).toBeDefined();
            expect(result.user.email).toBe('logintest@example.com');
            expect(result.accessToken).toBeDefined();
            expect(result.refreshToken).toBeDefined();
        });

        it('should throw error for invalid email', async () => {
            await expect(authService.login('nonexistent@example.com', 'Password123!')).rejects.toThrow('Invalid email or password');
        });

        it('should throw error for invalid password', async () => {
            await expect(authService.login('logintest@example.com', 'WrongPassword!')).rejects.toThrow('Invalid email or password');
        });

        it('should increment failed login attempts on wrong password', async () => {
            try {
                await authService.login('logintest@example.com', 'WrongPassword!');
            } catch (e) {}

            const user = User.findByEmail('logintest@example.com');
            expect(user.failed_login_attempts).toBe(1);
        });

        it('should lock account after 5 failed attempts', async () => {
            for (let i = 0; i < 5; i++) {
                try {
                    await authService.login('logintest@example.com', 'WrongPassword!');
                } catch (e) {}
            }

            await expect(authService.login('logintest@example.com', 'Password123!')).rejects.toThrow('Account locked');
        });

        it('should reset failed attempts on successful login', async () => {
            try {
                await authService.login('logintest@example.com', 'WrongPassword!');
            } catch (e) {}

            await authService.login('logintest@example.com', 'Password123!');

            const user = User.findByEmail('logintest@example.com');
            expect(user.failed_login_attempts).toBe(0);
        });

        it('should throw error for disabled account', async () => {
            const user = User.findByEmail('logintest@example.com');
            User.update(user.id, { isActive: 0 });

            await expect(authService.login('logintest@example.com', 'Password123!')).rejects.toThrow('Account is disabled');
        });

        it('should store device info with refresh token', async () => {
            const result = await authService.login('logintest@example.com', 'Password123!', 'Test Browser', '127.0.0.1');

            const token = RefreshToken.findByToken(result.refreshToken);
            expect(token.device_info).toBe('Test Browser');
            expect(token.ip_address).toBe('127.0.0.1');
        });
    });

    describe('refreshTokens', () => {
        let loginResult;

        beforeEach(async () => {
            await authService.register({
                email: 'refreshtest@example.com',
                password: 'Password123!',
                firstName: 'Refresh',
                lastName: 'Test',
            });

            loginResult = await authService.login('refreshtest@example.com', 'Password123!');
        });

        it('should refresh tokens successfully', async () => {
            const result = await authService.refreshTokens(loginResult.refreshToken);

            expect(result.user).toBeDefined();
            expect(result.accessToken).toBeDefined();
            expect(result.refreshToken).toBeDefined();
            expect(result.refreshToken).not.toBe(loginResult.refreshToken);
        });

        it('should throw error for invalid refresh token', async () => {
            await expect(authService.refreshTokens('invalid-token')).rejects.toThrow();
        });

        it('should throw error for already used refresh token', async () => {
            await authService.refreshTokens(loginResult.refreshToken);

            await expect(authService.refreshTokens(loginResult.refreshToken)).rejects.toThrow();
        });
    });

    describe('logout', () => {
        it('should revoke refresh token', async () => {
            const registerResult = await authService.register({
                email: 'logouttest@example.com',
                password: 'Password123!',
                firstName: 'Logout',
                lastName: 'Test',
            });

            authService.logout(registerResult.refreshToken);

            const token = RefreshToken.findByToken(registerResult.refreshToken);
            expect(token.revoked_at).not.toBeNull();
        });
    });

    describe('getCurrentUser', () => {
        let testUser;

        beforeEach(async () => {
            const result = await authService.register({
                email: 'currentuser@example.com',
                password: 'Password123!',
                firstName: 'Current',
                lastName: 'User',
                phone: '+1234567890',
            });
            testUser = result.user;
        });

        it('should return current user with decrypted phone', () => {
            const user = authService.getCurrentUser(testUser.id);

            expect(user.id).toBe(testUser.id);
            expect(user.email).toBe('currentuser@example.com');
            expect(user.firstName).toBe('Current');
            expect(user.lastName).toBe('User');
            expect(user.phone).toBe('+1234567890');
        });

        it('should include roles and permissions', () => {
            const user = authService.getCurrentUser(testUser.id);

            expect(user.roles).toBeDefined();
            expect(user.roles.length).toBeGreaterThan(0);
            expect(user.permissions).toBeDefined();
        });

        it('should throw error for non-existent user', () => {
            expect(() => {
                authService.getCurrentUser(99999);
            }).toThrow('User not found');
        });
    });
});

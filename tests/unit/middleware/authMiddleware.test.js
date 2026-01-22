const { authenticate, optionalAuth } = require('../../../src/middleware/authMiddleware');
const { generateAccessToken } = require('../../../src/services/tokenService');
const User = require('../../../src/models/User');
const Role = require('../../../src/models/Role');
const { hashPassword } = require('../../../src/utils/passwordUtils');
const jwt = require('jsonwebtoken');

describe('Auth Middleware', () => {
    let testUser;
    let testRoles;
    let validToken;

    beforeEach(async () => {
        const hashedPassword = await hashPassword('TestPassword123!');
        testUser = User.create({
            email: 'middleware@example.com',
            password: hashedPassword,
            firstName: 'Middleware',
            lastName: 'Test',
        });

        const userRole = Role.findByName('user');
        User.assignRole(testUser.id, userRole.id);
        testRoles = User.getRoles(testUser.id);

        validToken = generateAccessToken(testUser, testRoles);
    });

    describe('authenticate', () => {
        it('should authenticate valid token', async () => {
            const req = {
                headers: {
                    authorization: `Bearer ${validToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(next).toHaveBeenCalled();
            expect(req.user).toBeDefined();
            expect(req.user.id).toBe(testUser.id);
            expect(req.user.email).toBe('middleware@example.com');
        });

        it('should include roles and permissions in req.user', async () => {
            const req = {
                headers: {
                    authorization: `Bearer ${validToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(req.user.roles).toContain('user');
            expect(req.user.permissions).toBeDefined();
        });

        it('should reject missing authorization header', async () => {
            const req = { headers: {} };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('TOKEN_MISSING');
        });

        it('should reject non-Bearer authorization', async () => {
            const req = {
                headers: {
                    authorization: `Basic ${validToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should reject invalid token', async () => {
            const req = {
                headers: {
                    authorization: 'Bearer invalid.token.here',
                },
            };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('TOKEN_INVALID');
        });

        it('should reject expired token', async () => {
            const expiredToken = jwt.sign(
                { sub: testUser.id, email: testUser.email, type: 'access' },
                process.env.JWT_ACCESS_SECRET,
                { expiresIn: '-1s' }
            );

            const req = {
                headers: {
                    authorization: `Bearer ${expiredToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('TOKEN_EXPIRED');
        });

        it('should reject token for non-existent user', async () => {
            const fakeToken = jwt.sign(
                { sub: 99999, email: 'fake@example.com', type: 'access' },
                process.env.JWT_ACCESS_SECRET,
                { expiresIn: '15m' }
            );

            const req = {
                headers: {
                    authorization: `Bearer ${fakeToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should reject token for disabled user', async () => {
            User.update(testUser.id, { isActive: 0 });

            const req = {
                headers: {
                    authorization: `Bearer ${validToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('ACCOUNT_DISABLED');
        });

        it('should reject token for locked user', async () => {
            const lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
            User.lockAccount(testUser.id, lockUntil);

            const req = {
                headers: {
                    authorization: `Bearer ${validToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await authenticate(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('ACCOUNT_LOCKED');
        });
    });

    describe('optionalAuth', () => {
        it('should authenticate valid token', async () => {
            const req = {
                headers: {
                    authorization: `Bearer ${validToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await optionalAuth(req, res, next);

            expect(next).toHaveBeenCalled();
            expect(req.user).toBeDefined();
            expect(req.user.id).toBe(testUser.id);
        });

        it('should continue without error for missing token', async () => {
            const req = { headers: {} };
            const res = {};
            const next = jest.fn();

            await optionalAuth(req, res, next);

            expect(next).toHaveBeenCalledWith();
            expect(req.user).toBeUndefined();
        });

        it('should continue without error for invalid token', async () => {
            const req = {
                headers: {
                    authorization: 'Bearer invalid.token',
                },
            };
            const res = {};
            const next = jest.fn();

            await optionalAuth(req, res, next);

            expect(next).toHaveBeenCalledWith();
            expect(req.user).toBeUndefined();
        });

        it('should not set user for disabled account', async () => {
            User.update(testUser.id, { isActive: 0 });

            const req = {
                headers: {
                    authorization: `Bearer ${validToken}`,
                },
            };
            const res = {};
            const next = jest.fn();

            await optionalAuth(req, res, next);

            expect(next).toHaveBeenCalled();
            expect(req.user).toBeUndefined();
        });
    });
});

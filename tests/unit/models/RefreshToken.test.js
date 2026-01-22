const RefreshToken = require('../../../src/models/RefreshToken');
const User = require('../../../src/models/User');
const { hashPassword } = require('../../../src/utils/passwordUtils');
const { v4: uuidv4 } = require('uuid');

describe('RefreshToken Model', () => {
    let testUser;
    let testToken;

    beforeEach(async () => {
        const hashedPassword = await hashPassword('TestPassword123!');
        testUser = User.create({
            email: 'tokenuser@example.com',
            password: hashedPassword,
            firstName: 'Token',
            lastName: 'User',
        });

        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        testToken = RefreshToken.create({
            userId: testUser.id,
            token: uuidv4(),
            tokenFamily: uuidv4(),
            expiresAt,
            deviceInfo: 'Test Browser',
            ipAddress: '127.0.0.1',
        });
    });

    describe('create', () => {
        it('should create a new refresh token', () => {
            const token = uuidv4();
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

            const refreshToken = RefreshToken.create({
                userId: testUser.id,
                token,
                tokenFamily: uuidv4(),
                expiresAt,
            });

            expect(refreshToken).toBeDefined();
            expect(refreshToken.id).toBeDefined();
            expect(refreshToken.token).toBe(token);
            expect(refreshToken.user_id).toBe(testUser.id);
            expect(refreshToken.revoked_at).toBeNull();
        });

        it('should create token with device info', () => {
            const refreshToken = RefreshToken.create({
                userId: testUser.id,
                token: uuidv4(),
                tokenFamily: uuidv4(),
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                deviceInfo: 'Mozilla/5.0 Chrome',
                ipAddress: '192.168.1.1',
            });

            expect(refreshToken.device_info).toBe('Mozilla/5.0 Chrome');
            expect(refreshToken.ip_address).toBe('192.168.1.1');
        });

        it('should throw error for duplicate token', () => {
            expect(() => {
                RefreshToken.create({
                    userId: testUser.id,
                    token: testToken.token,
                    tokenFamily: uuidv4(),
                    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                });
            }).toThrow();
        });
    });

    describe('findById', () => {
        it('should find token by id', () => {
            const found = RefreshToken.findById(testToken.id);

            expect(found).toBeDefined();
            expect(found.id).toBe(testToken.id);
        });

        it('should return undefined for non-existent id', () => {
            const found = RefreshToken.findById(99999);
            expect(found).toBeUndefined();
        });
    });

    describe('findByToken', () => {
        it('should find by token string', () => {
            const found = RefreshToken.findByToken(testToken.token);

            expect(found).toBeDefined();
            expect(found.token).toBe(testToken.token);
        });

        it('should return undefined for non-existent token', () => {
            const found = RefreshToken.findByToken('nonexistent-token');
            expect(found).toBeUndefined();
        });
    });

    describe('findByUserId', () => {
        it('should find all active tokens for user', () => {
            RefreshToken.create({
                userId: testUser.id,
                token: uuidv4(),
                tokenFamily: uuidv4(),
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            });

            const tokens = RefreshToken.findByUserId(testUser.id);

            expect(tokens.length).toBe(2);
        });

        it('should not include revoked tokens', () => {
            RefreshToken.revoke(testToken.id, 'logout');

            const tokens = RefreshToken.findByUserId(testUser.id);

            expect(tokens.length).toBe(0);
        });

        it('should return empty array for user with no tokens', async () => {
            const hashedPassword = await hashPassword('Password123!');
            const newUser = User.create({
                email: 'notoken@example.com',
                password: hashedPassword,
                firstName: 'No',
                lastName: 'Token',
            });

            const tokens = RefreshToken.findByUserId(newUser.id);

            expect(tokens).toEqual([]);
        });
    });

    describe('revoke', () => {
        it('should revoke token by id', () => {
            RefreshToken.revoke(testToken.id, 'logout');

            const revoked = RefreshToken.findById(testToken.id);

            expect(revoked.revoked_at).not.toBeNull();
            expect(revoked.revoke_reason).toBe('logout');
        });

        it('should use default reason', () => {
            RefreshToken.revoke(testToken.id);

            const revoked = RefreshToken.findById(testToken.id);

            expect(revoked.revoke_reason).toBe('logout');
        });
    });

    describe('revokeByToken', () => {
        it('should revoke by token string', () => {
            RefreshToken.revokeByToken(testToken.token, 'manual');

            const revoked = RefreshToken.findByToken(testToken.token);

            expect(revoked.revoked_at).not.toBeNull();
            expect(revoked.revoke_reason).toBe('manual');
        });
    });

    describe('revokeByFamily', () => {
        it('should revoke all tokens in family', () => {
            const family = uuidv4();

            RefreshToken.create({
                userId: testUser.id,
                token: uuidv4(),
                tokenFamily: family,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            });

            RefreshToken.create({
                userId: testUser.id,
                token: uuidv4(),
                tokenFamily: family,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            });

            const result = RefreshToken.revokeByFamily(family, 'suspicious');

            expect(result.changes).toBe(2);
        });
    });

    describe('revokeAllForUser', () => {
        it('should revoke all tokens for user', () => {
            RefreshToken.create({
                userId: testUser.id,
                token: uuidv4(),
                tokenFamily: uuidv4(),
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            });

            const result = RefreshToken.revokeAllForUser(testUser.id, 'logout_all');

            expect(result.changes).toBe(2);

            const tokens = RefreshToken.findByUserId(testUser.id);
            expect(tokens.length).toBe(0);
        });
    });

    describe('isValid', () => {
        it('should return true for valid token', () => {
            const isValid = RefreshToken.isValid(testToken.token);
            expect(isValid).toBe(true);
        });

        it('should return false for revoked token', () => {
            RefreshToken.revoke(testToken.id);

            const isValid = RefreshToken.isValid(testToken.token);
            expect(isValid).toBe(false);
        });

        it('should return false for expired token', () => {
            const expiredToken = RefreshToken.create({
                userId: testUser.id,
                token: uuidv4(),
                tokenFamily: uuidv4(),
                expiresAt: new Date(Date.now() - 1000).toISOString(),
            });

            const isValid = RefreshToken.isValid(expiredToken.token);
            expect(isValid).toBe(false);
        });

        it('should return false for non-existent token', () => {
            const isValid = RefreshToken.isValid('nonexistent');
            expect(isValid).toBe(false);
        });
    });

    describe('cleanupExpired', () => {
        it('should delete expired tokens', () => {
            RefreshToken.create({
                userId: testUser.id,
                token: uuidv4(),
                tokenFamily: uuidv4(),
                expiresAt: new Date(Date.now() - 1000).toISOString(),
            });

            RefreshToken.create({
                userId: testUser.id,
                token: uuidv4(),
                tokenFamily: uuidv4(),
                expiresAt: new Date(Date.now() - 2000).toISOString(),
            });

            const result = RefreshToken.cleanupExpired();

            expect(result.changes).toBeGreaterThanOrEqual(2);
        });
    });
});

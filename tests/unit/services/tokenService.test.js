const jwt = require('jsonwebtoken');
const {
    generateAccessToken,
    generateRefreshToken,
    verifyAccessToken,
    rotateRefreshToken,
    revokeRefreshToken,
    revokeAllUserTokens,
} = require('../../../src/services/tokenService');
const User = require('../../../src/models/User');
const Role = require('../../../src/models/Role');
const RefreshToken = require('../../../src/models/RefreshToken');
const { hashPassword } = require('../../../src/utils/passwordUtils');

describe('Token Service', () => {
    let testUser;
    let testRoles;

    beforeEach(async () => {
        const hashedPassword = await hashPassword('TestPassword123!');
        testUser = User.create({
            email: 'tokentest@example.com',
            password: hashedPassword,
            firstName: 'Token',
            lastName: 'Test',
        });

        const userRole = Role.findByName('user');
        User.assignRole(testUser.id, userRole.id);
        testRoles = User.getRoles(testUser.id);
    });

    describe('generateAccessToken', () => {
        it('should generate valid JWT access token', () => {
            const token = generateAccessToken(testUser, testRoles);

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
            expect(token.split('.').length).toBe(3);
        });

        it('should include user info in payload', () => {
            const token = generateAccessToken(testUser, testRoles);
            const decoded = jwt.decode(token);

            expect(decoded.sub).toBe(testUser.id);
            expect(decoded.email).toBe(testUser.email);
            expect(decoded.type).toBe('access');
        });

        it('should include roles in payload', () => {
            const token = generateAccessToken(testUser, testRoles);
            const decoded = jwt.decode(token);

            expect(decoded.roles).toContain('user');
        });

        it('should have expiration time', () => {
            const token = generateAccessToken(testUser, testRoles);
            const decoded = jwt.decode(token);

            expect(decoded.exp).toBeDefined();
            expect(decoded.iat).toBeDefined();
            expect(decoded.exp).toBeGreaterThan(decoded.iat);
        });
    });

    describe('generateRefreshToken', () => {
        it('should generate refresh token and store in database', async () => {
            const token = await generateRefreshToken(testUser.id);

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');

            const stored = RefreshToken.findByToken(token);
            expect(stored).toBeDefined();
            expect(stored.user_id).toBe(testUser.id);
        });

        it('should store device info and IP', async () => {
            const token = await generateRefreshToken(testUser.id, 'Test Browser', '192.168.1.1');

            const stored = RefreshToken.findByToken(token);

            expect(stored.device_info).toBe('Test Browser');
            expect(stored.ip_address).toBe('192.168.1.1');
        });

        it('should set expiration date', async () => {
            const token = await generateRefreshToken(testUser.id);

            const stored = RefreshToken.findByToken(token);
            const expiresAt = new Date(stored.expires_at);
            const now = new Date();

            expect(expiresAt).toBeInstanceOf(Date);
            expect(expiresAt.getTime()).toBeGreaterThan(now.getTime());
        });
    });

    describe('verifyAccessToken', () => {
        it('should verify valid token', () => {
            const token = generateAccessToken(testUser, testRoles);
            const decoded = verifyAccessToken(token);

            expect(decoded.sub).toBe(testUser.id);
            expect(decoded.email).toBe(testUser.email);
        });

        it('should throw error for invalid token', () => {
            expect(() => {
                verifyAccessToken('invalid.token.here');
            }).toThrow();
        });

        it('should throw error for expired token', () => {
            const expiredToken = jwt.sign(
                { sub: testUser.id, email: testUser.email, type: 'access' },
                process.env.JWT_ACCESS_SECRET,
                { expiresIn: '-1s' }
            );

            try {
                verifyAccessToken(expiredToken);
                fail('Should have thrown an error');
            } catch (error) {
                expect(error.code).toBe('TOKEN_EXPIRED');
            }
        });

        it('should throw error for tampered token', () => {
            const token = generateAccessToken(testUser, testRoles);
            const tampered = token.slice(0, -5) + 'xxxxx';

            expect(() => {
                verifyAccessToken(tampered);
            }).toThrow();
        });
    });

    describe('rotateRefreshToken', () => {
        it('should rotate token and return new one', async () => {
            const oldToken = await generateRefreshToken(testUser.id);
            const newToken = await rotateRefreshToken(oldToken, testUser.id);

            expect(newToken).toBeDefined();
            expect(newToken).not.toBe(oldToken);

            const oldStored = RefreshToken.findByToken(oldToken);
            expect(oldStored.revoked_at).not.toBeNull();
            expect(oldStored.revoke_reason).toBe('rotation');

            const newStored = RefreshToken.findByToken(newToken);
            expect(newStored).toBeDefined();
            expect(newStored.revoked_at).toBeNull();
        });

        it('should throw error for invalid token', async () => {
            await expect(rotateRefreshToken('invalid-token', testUser.id)).rejects.toThrow();
        });

        it('should throw error and revoke family for reused token', async () => {
            const oldToken = await generateRefreshToken(testUser.id);

            await rotateRefreshToken(oldToken, testUser.id);

            try {
                await rotateRefreshToken(oldToken, testUser.id);
                fail('Should have thrown an error');
            } catch (error) {
                expect(error.code).toBe('TOKEN_REUSED');
            }
        });

        it('should throw error for expired token', async () => {
            const { getDatabase } = require('../../../src/database/db');
            const db = getDatabase();
            const { v4: uuidv4 } = require('uuid');

            const expiredToken = uuidv4();
            db.prepare(`
                INSERT INTO refresh_tokens (user_id, token, token_family, expires_at)
                VALUES (?, ?, ?, datetime('now', '-1 day'))
            `).run(testUser.id, expiredToken, uuidv4());

            try {
                await rotateRefreshToken(expiredToken, testUser.id);
                fail('Should have thrown an error');
            } catch (error) {
                expect(error.code).toBe('REFRESH_TOKEN_EXPIRED');
            }
        });
    });

    describe('revokeRefreshToken', () => {
        it('should revoke token', async () => {
            const token = await generateRefreshToken(testUser.id);
            revokeRefreshToken(token);

            const stored = RefreshToken.findByToken(token);
            expect(stored.revoked_at).not.toBeNull();
            expect(stored.revoke_reason).toBe('logout');
        });
    });

    describe('revokeAllUserTokens', () => {
        it('should revoke all tokens for user', async () => {
            await generateRefreshToken(testUser.id);
            await generateRefreshToken(testUser.id);
            await generateRefreshToken(testUser.id);

            revokeAllUserTokens(testUser.id);

            const tokens = RefreshToken.findByUserId(testUser.id);
            expect(tokens.length).toBe(0);
        });
    });
});

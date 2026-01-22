const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Role = require('../../src/models/Role');

describe('Auth API Endpoints', () => {
    describe('POST /api/v1/auth/register', () => {
        it('should register new user successfully', async () => {
            const res = await request(app).post('/api/v1/auth/register').send({
                email: 'register@test.com',
                password: 'Password123!',
                firstName: 'Register',
                lastName: 'Test',
            });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.user.email).toBe('register@test.com');
            expect(res.body.data.accessToken).toBeDefined();
            expect(res.body.data.refreshToken).toBeDefined();
        });

        it('should register user with phone number', async () => {
            const res = await request(app).post('/api/v1/auth/register').send({
                email: 'phone@test.com',
                password: 'Password123!',
                firstName: 'Phone',
                lastName: 'Test',
                phone: '+1234567890',
            });

            expect(res.status).toBe(201);
        });

        it('should reject invalid email', async () => {
            const res = await request(app).post('/api/v1/auth/register').send({
                email: 'invalid-email',
                password: 'Password123!',
                firstName: 'Test',
                lastName: 'User',
            });

            expect(res.status).toBe(400);
            expect(res.body.error.code).toBe('VALIDATION_ERROR');
        });

        it('should reject weak password', async () => {
            const res = await request(app).post('/api/v1/auth/register').send({
                email: 'weak@test.com',
                password: '123456',
                firstName: 'Weak',
                lastName: 'Password',
            });

            expect(res.status).toBe(400);
            expect(res.body.error.code).toBe('VALIDATION_ERROR');
        });

        it('should reject short first name', async () => {
            const res = await request(app).post('/api/v1/auth/register').send({
                email: 'short@test.com',
                password: 'Password123!',
                firstName: 'A',
                lastName: 'User',
            });

            expect(res.status).toBe(400);
        });

        it('should reject duplicate email', async () => {
            await request(app).post('/api/v1/auth/register').send({
                email: 'duplicate@test.com',
                password: 'Password123!',
                firstName: 'First',
                lastName: 'User',
            });

            const res = await request(app).post('/api/v1/auth/register').send({
                email: 'duplicate@test.com',
                password: 'Password123!',
                firstName: 'Second',
                lastName: 'User',
            });

            expect(res.status).toBe(409);
            expect(res.body.error.code).toBe('EMAIL_EXISTS');
        });
    });

    describe('POST /api/v1/auth/login', () => {
        beforeEach(async () => {
            await request(app).post('/api/v1/auth/register').send({
                email: 'login@test.com',
                password: 'Password123!',
                firstName: 'Login',
                lastName: 'Test',
            });
        });

        it('should login with valid credentials', async () => {
            const res = await request(app).post('/api/v1/auth/login').send({
                email: 'login@test.com',
                password: 'Password123!',
            });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.user.email).toBe('login@test.com');
            expect(res.body.data.accessToken).toBeDefined();
            expect(res.body.data.refreshToken).toBeDefined();
        });

        it('should reject invalid email', async () => {
            const res = await request(app).post('/api/v1/auth/login').send({
                email: 'nonexistent@test.com',
                password: 'Password123!',
            });

            expect(res.status).toBe(401);
            expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
        });

        it('should reject invalid password', async () => {
            const res = await request(app).post('/api/v1/auth/login').send({
                email: 'login@test.com',
                password: 'WrongPassword!',
            });

            expect(res.status).toBe(401);
            expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
        });

        it('should reject login for disabled account', async () => {
            const user = User.findByEmail('login@test.com');
            User.update(user.id, { isActive: 0 });

            const res = await request(app).post('/api/v1/auth/login').send({
                email: 'login@test.com',
                password: 'Password123!',
            });

            expect(res.status).toBe(403);
            expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
        });
    });

    describe('POST /api/v1/auth/refresh-token', () => {
        let refreshToken;

        beforeEach(async () => {
            const registerRes = await request(app).post('/api/v1/auth/register').send({
                email: 'refresh@test.com',
                password: 'Password123!',
                firstName: 'Refresh',
                lastName: 'Test',
            });
            refreshToken = registerRes.body.data.refreshToken;
        });

        it('should refresh tokens successfully', async () => {
            const res = await request(app).post('/api/v1/auth/refresh-token').send({
                refreshToken,
            });

            expect(res.status).toBe(200);
            expect(res.body.data.accessToken).toBeDefined();
            expect(res.body.data.refreshToken).toBeDefined();
            expect(res.body.data.refreshToken).not.toBe(refreshToken);
        });

        it('should reject missing refresh token', async () => {
            const res = await request(app).post('/api/v1/auth/refresh-token').send({});

            expect(res.status).toBe(400);
        });

        it('should reject invalid refresh token', async () => {
            const res = await request(app).post('/api/v1/auth/refresh-token').send({
                refreshToken: 'invalid-token',
            });

            expect(res.status).toBe(401);
        });

        it('should reject reused refresh token', async () => {
            await request(app).post('/api/v1/auth/refresh-token').send({ refreshToken });

            const res = await request(app).post('/api/v1/auth/refresh-token').send({ refreshToken });

            expect(res.status).toBe(401);
        });
    });

    describe('GET /api/v1/auth/me', () => {
        let accessToken;

        beforeEach(async () => {
            const registerRes = await request(app).post('/api/v1/auth/register').send({
                email: 'me@test.com',
                password: 'Password123!',
                firstName: 'Me',
                lastName: 'Test',
            });
            accessToken = registerRes.body.data.accessToken;
        });

        it('should return current user', async () => {
            const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${accessToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data.email).toBe('me@test.com');
            expect(res.body.data.roles).toBeDefined();
            expect(res.body.data.permissions).toBeDefined();
        });

        it('should reject missing token', async () => {
            const res = await request(app).get('/api/v1/auth/me');

            expect(res.status).toBe(401);
        });

        it('should reject invalid token', async () => {
            const res = await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer invalid-token');

            expect(res.status).toBe(401);
        });
    });

    describe('POST /api/v1/auth/logout', () => {
        let accessToken;
        let refreshToken;

        beforeEach(async () => {
            const registerRes = await request(app).post('/api/v1/auth/register').send({
                email: 'logout@test.com',
                password: 'Password123!',
                firstName: 'Logout',
                lastName: 'Test',
            });
            accessToken = registerRes.body.data.accessToken;
            refreshToken = registerRes.body.data.refreshToken;
        });

        it('should logout successfully', async () => {
            const res = await request(app)
                .post('/api/v1/auth/logout')
                .set('Authorization', `Bearer ${accessToken}`)
                .send({ refreshToken });

            expect(res.status).toBe(200);
            expect(res.body.data.message).toBe('Logged out successfully');
        });

        it('should reject logout without authentication', async () => {
            const res = await request(app).post('/api/v1/auth/logout').send({ refreshToken });

            expect(res.status).toBe(401);
        });
    });
});

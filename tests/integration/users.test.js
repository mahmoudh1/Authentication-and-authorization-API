const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Role = require('../../src/models/Role');
const { hashPassword } = require('../../src/utils/passwordUtils');

describe('Users API Endpoints', () => {
    let adminToken;
    let userToken;
    let adminUser;
    let regularUser;

    beforeEach(async () => {
        const adminRes = await request(app).post('/api/v1/auth/register').send({
            email: 'admin@test.com',
            password: 'Password123!',
            firstName: 'Admin',
            lastName: 'User',
        });
        adminUser = adminRes.body.data.user;

        const adminRole = Role.findByName('admin');
        User.assignRole(adminUser.id, adminRole.id);

        const adminLoginRes = await request(app).post('/api/v1/auth/login').send({
            email: 'admin@test.com',
            password: 'Password123!',
        });
        adminToken = adminLoginRes.body.data.accessToken;

        const userRes = await request(app).post('/api/v1/auth/register').send({
            email: 'regular@test.com',
            password: 'Password123!',
            firstName: 'Regular',
            lastName: 'User',
        });
        regularUser = userRes.body.data.user;
        userToken = userRes.body.data.accessToken;
    });

    describe('GET /api/v1/users', () => {
        it('should list users for admin', async () => {
            const res = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.meta.pagination).toBeDefined();
        });

        it('should support pagination', async () => {
            const res = await request(app).get('/api/v1/users?page=1&limit=1').set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data.length).toBe(1);
            expect(res.body.meta.pagination.limit).toBe(1);
        });

        it('should reject for regular user', async () => {
            const res = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(403);
        });

        it('should reject without authentication', async () => {
            const res = await request(app).get('/api/v1/users');

            expect(res.status).toBe(401);
        });
    });

    describe('GET /api/v1/users/:id', () => {
        it('should get user by id for admin', async () => {
            const res = await request(app).get(`/api/v1/users/${regularUser.id}`).set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data.email).toBe('regular@test.com');
        });

        it('should allow user to get own profile', async () => {
            const res = await request(app).get(`/api/v1/users/${regularUser.id}`).set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data.email).toBe('regular@test.com');
        });

        it('should reject user getting other profile', async () => {
            const res = await request(app).get(`/api/v1/users/${adminUser.id}`).set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(403);
        });

        it('should return 404 for non-existent user', async () => {
            const res = await request(app).get('/api/v1/users/99999').set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(404);
        });
    });

    describe('POST /api/v1/users', () => {
        it('should create user for admin', async () => {
            const res = await request(app).post('/api/v1/users').set('Authorization', `Bearer ${adminToken}`).send({
                email: 'created@test.com',
                password: 'Password123!',
                firstName: 'Created',
                lastName: 'User',
            });

            expect(res.status).toBe(201);
            expect(res.body.data.email).toBe('created@test.com');
        });

        it('should create user with roles', async () => {
            const modRole = Role.findByName('moderator');

            const res = await request(app)
                .post('/api/v1/users')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    email: 'withrole@test.com',
                    password: 'Password123!',
                    firstName: 'With',
                    lastName: 'Role',
                    roleIds: [modRole.id],
                });

            expect(res.status).toBe(201);
            expect(res.body.data.roles.some((r) => r.name === 'moderator')).toBe(true);
        });

        it('should reject for regular user', async () => {
            const res = await request(app).post('/api/v1/users').set('Authorization', `Bearer ${userToken}`).send({
                email: 'new@test.com',
                password: 'Password123!',
                firstName: 'New',
                lastName: 'User',
            });

            expect(res.status).toBe(403);
        });

        it('should reject duplicate email', async () => {
            const res = await request(app).post('/api/v1/users').set('Authorization', `Bearer ${adminToken}`).send({
                email: 'regular@test.com',
                password: 'Password123!',
                firstName: 'Duplicate',
                lastName: 'Email',
            });

            expect(res.status).toBe(409);
        });
    });

    describe('PUT /api/v1/users/:id', () => {
        it('should update user for admin', async () => {
            const res = await request(app).put(`/api/v1/users/${regularUser.id}`).set('Authorization', `Bearer ${adminToken}`).send({
                firstName: 'Updated',
                lastName: 'Name',
            });

            expect(res.status).toBe(200);
            expect(res.body.data.firstName).toBe('Updated');
        });

        it('should allow user to update own profile', async () => {
            const res = await request(app).put(`/api/v1/users/${regularUser.id}`).set('Authorization', `Bearer ${userToken}`).send({
                firstName: 'Self',
                lastName: 'Updated',
            });

            expect(res.status).toBe(200);
            expect(res.body.data.firstName).toBe('Self');
        });

        it('should reject user updating other profile', async () => {
            const res = await request(app).put(`/api/v1/users/${adminUser.id}`).set('Authorization', `Bearer ${userToken}`).send({
                firstName: 'Hacked',
            });

            expect(res.status).toBe(403);
        });

        it('should update isActive for admin', async () => {
            const res = await request(app).put(`/api/v1/users/${regularUser.id}`).set('Authorization', `Bearer ${adminToken}`).send({
                isActive: false,
            });

            expect(res.status).toBe(200);
            expect(res.body.data.isActive).toBe(false);
        });
    });

    describe('DELETE /api/v1/users/:id', () => {
        it('should delete user for admin', async () => {
            const res = await request(app).delete(`/api/v1/users/${regularUser.id}`).set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(200);

            const checkRes = await request(app).get(`/api/v1/users/${regularUser.id}`).set('Authorization', `Bearer ${adminToken}`);

            expect(checkRes.status).toBe(404);
        });

        it('should reject for regular user', async () => {
            const res = await request(app).delete(`/api/v1/users/${regularUser.id}`).set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(403);
        });
    });

    describe('User Role Management', () => {
        describe('GET /api/v1/users/:id/roles', () => {
            it('should get user roles for admin', async () => {
                const res = await request(app).get(`/api/v1/users/${regularUser.id}/roles`).set('Authorization', `Bearer ${adminToken}`);

                expect(res.status).toBe(200);
                expect(res.body.data).toBeInstanceOf(Array);
            });
        });

        describe('POST /api/v1/users/:id/roles', () => {
            it('should assign role to user', async () => {
                const modRole = Role.findByName('moderator');

                const res = await request(app)
                    .post(`/api/v1/users/${regularUser.id}/roles`)
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send({ roleId: modRole.id });

                expect(res.status).toBe(200);
                expect(res.body.data.some((r) => r.name === 'moderator')).toBe(true);
            });

            it('should reject for regular user', async () => {
                const modRole = Role.findByName('moderator');

                const res = await request(app)
                    .post(`/api/v1/users/${regularUser.id}/roles`)
                    .set('Authorization', `Bearer ${userToken}`)
                    .send({ roleId: modRole.id });

                expect(res.status).toBe(403);
            });
        });

        describe('DELETE /api/v1/users/:id/roles/:roleId', () => {
            it('should remove role from user', async () => {
                const userRole = Role.findByName('user');

                const res = await request(app)
                    .delete(`/api/v1/users/${regularUser.id}/roles/${userRole.id}`)
                    .set('Authorization', `Bearer ${adminToken}`);

                expect(res.status).toBe(200);
            });
        });
    });
});

const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Role = require('../../src/models/Role');
const Permission = require('../../src/models/Permission');

describe('Roles API Endpoints', () => {
    let adminToken;
    let userToken;
    let adminUser;

    beforeEach(async () => {
        const adminRes = await request(app).post('/api/v1/auth/register').send({
            email: 'roleadmin@test.com',
            password: 'Password123!',
            firstName: 'Role',
            lastName: 'Admin',
        });
        adminUser = adminRes.body.data.user;

        const adminRole = Role.findByName('admin');
        User.assignRole(adminUser.id, adminRole.id);

        const adminLoginRes = await request(app).post('/api/v1/auth/login').send({
            email: 'roleadmin@test.com',
            password: 'Password123!',
        });
        adminToken = adminLoginRes.body.data.accessToken;

        const userRes = await request(app).post('/api/v1/auth/register').send({
            email: 'roleuser@test.com',
            password: 'Password123!',
            firstName: 'Role',
            lastName: 'User',
        });
        userToken = userRes.body.data.accessToken;
    });

    describe('GET /api/v1/roles', () => {
        it('should list all roles for admin', async () => {
            const res = await request(app).get('/api/v1/roles').set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.data.length).toBeGreaterThanOrEqual(4);
        });

        it('should reject for regular user', async () => {
            const res = await request(app).get('/api/v1/roles').set('Authorization', `Bearer ${userToken}`);

            expect(res.status).toBe(403);
        });

        it('should reject without authentication', async () => {
            const res = await request(app).get('/api/v1/roles');

            expect(res.status).toBe(401);
        });
    });

    describe('GET /api/v1/roles/permissions', () => {
        it('should list all permissions for admin', async () => {
            const res = await request(app).get('/api/v1/roles/permissions').set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.data.some((p) => p.name === 'users:create')).toBe(true);
        });
    });

    describe('GET /api/v1/roles/:id', () => {
        it('should get role by id with permissions', async () => {
            const adminRole = Role.findByName('admin');

            const res = await request(app).get(`/api/v1/roles/${adminRole.id}`).set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data.name).toBe('admin');
            expect(res.body.data.permissions).toBeInstanceOf(Array);
        });

        it('should return 404 for non-existent role', async () => {
            const res = await request(app).get('/api/v1/roles/99999').set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(404);
        });
    });

    describe('POST /api/v1/roles', () => {
        it('should create new role', async () => {
            const res = await request(app).post('/api/v1/roles').set('Authorization', `Bearer ${adminToken}`).send({
                name: 'test_role',
                description: 'A test role',
            });

            expect(res.status).toBe(201);
            expect(res.body.data.name).toBe('test_role');
            expect(res.body.data.description).toBe('A test role');
        });

        it('should reject invalid role name', async () => {
            const res = await request(app).post('/api/v1/roles').set('Authorization', `Bearer ${adminToken}`).send({
                name: 'Invalid Role Name!',
            });

            expect(res.status).toBe(400);
        });

        it('should reject duplicate role name', async () => {
            const res = await request(app).post('/api/v1/roles').set('Authorization', `Bearer ${adminToken}`).send({
                name: 'admin',
            });

            expect(res.status).toBe(409);
        });
    });

    describe('PUT /api/v1/roles/:id', () => {
        let testRole;

        beforeEach(() => {
            testRole = Role.create({ name: 'updatable_test', description: 'Original' });
        });

        it('should update role', async () => {
            const res = await request(app).put(`/api/v1/roles/${testRole.id}`).set('Authorization', `Bearer ${adminToken}`).send({
                name: 'updated_test',
                description: 'Updated description',
            });

            expect(res.status).toBe(200);
            expect(res.body.data.name).toBe('updated_test');
            expect(res.body.data.description).toBe('Updated description');
        });

        it('should reject updating system role', async () => {
            const adminRole = Role.findByName('admin');

            const res = await request(app).put(`/api/v1/roles/${adminRole.id}`).set('Authorization', `Bearer ${adminToken}`).send({
                name: 'hacked_admin',
            });

            expect(res.status).toBe(403);
        });

        it('should return 404 for non-existent role', async () => {
            const res = await request(app).put('/api/v1/roles/99999').set('Authorization', `Bearer ${adminToken}`).send({
                name: 'nonexistent',
            });

            expect(res.status).toBe(404);
        });
    });

    describe('DELETE /api/v1/roles/:id', () => {
        let testRole;

        beforeEach(() => {
            testRole = Role.create({ name: 'deletable_test' });
        });

        it('should delete role', async () => {
            const res = await request(app).delete(`/api/v1/roles/${testRole.id}`).set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(200);

            const checkRes = await request(app).get(`/api/v1/roles/${testRole.id}`).set('Authorization', `Bearer ${adminToken}`);

            expect(checkRes.status).toBe(404);
        });

        it('should reject deleting system role', async () => {
            const adminRole = Role.findByName('admin');

            const res = await request(app).delete(`/api/v1/roles/${adminRole.id}`).set('Authorization', `Bearer ${adminToken}`);

            expect(res.status).toBe(403);
        });
    });

    describe('Role Permission Management', () => {
        let testRole;
        let testPermission;

        beforeEach(() => {
            testRole = Role.create({ name: 'perm_test_role' });
            testPermission = Permission.findByName('users:create');
        });

        describe('GET /api/v1/roles/:id/permissions', () => {
            it('should get role permissions', async () => {
                const adminRole = Role.findByName('admin');

                const res = await request(app).get(`/api/v1/roles/${adminRole.id}/permissions`).set('Authorization', `Bearer ${adminToken}`);

                expect(res.status).toBe(200);
                expect(res.body.data).toBeInstanceOf(Array);
            });
        });

        describe('POST /api/v1/roles/:id/permissions', () => {
            it('should add permission to role', async () => {
                const res = await request(app)
                    .post(`/api/v1/roles/${testRole.id}/permissions`)
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send({ permissionId: testPermission.id });

                expect(res.status).toBe(200);
                expect(res.body.data.some((p) => p.name === 'users:create')).toBe(true);
            });

            it('should return 404 for non-existent permission', async () => {
                const res = await request(app)
                    .post(`/api/v1/roles/${testRole.id}/permissions`)
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send({ permissionId: 99999 });

                expect(res.status).toBe(404);
            });
        });

        describe('DELETE /api/v1/roles/:id/permissions/:permissionId', () => {
            it('should remove permission from role', async () => {
                Role.addPermission(testRole.id, testPermission.id);

                const res = await request(app)
                    .delete(`/api/v1/roles/${testRole.id}/permissions/${testPermission.id}`)
                    .set('Authorization', `Bearer ${adminToken}`);

                expect(res.status).toBe(200);
                expect(res.body.data.some((p) => p.name === 'users:create')).toBe(false);
            });
        });
    });
});

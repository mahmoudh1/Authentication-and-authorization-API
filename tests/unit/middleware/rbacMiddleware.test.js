const { requirePermission, requireRole, requireOwnership, requirePermissionOrOwnership } = require('../../../src/middleware/rbacMiddleware');

describe('RBAC Middleware', () => {
    describe('requirePermission', () => {
        it('should allow access with required permission', () => {
            const middleware = requirePermission('users:read');
            const req = {
                user: {
                    id: 1,
                    roles: ['user'],
                    permissions: ['users:read', 'users:read_own'],
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });

        it('should allow admin access regardless of permissions', () => {
            const middleware = requirePermission('users:delete');
            const req = {
                user: {
                    id: 1,
                    roles: ['admin'],
                    permissions: [],
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });

        it('should deny access without required permission', () => {
            const middleware = requirePermission('users:delete');
            const req = {
                user: {
                    id: 1,
                    roles: ['user'],
                    permissions: ['users:read'],
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('FORBIDDEN');
        });

        it('should deny access for unauthenticated user', () => {
            const middleware = requirePermission('users:read');
            const req = {};
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('UNAUTHORIZED');
        });

        it('should allow access with any of multiple permissions', () => {
            const middleware = requirePermission('users:delete', 'users:update');
            const req = {
                user: {
                    id: 1,
                    roles: ['moderator'],
                    permissions: ['users:update'],
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });
    });

    describe('requireRole', () => {
        it('should allow access with required role', () => {
            const middleware = requireRole('admin');
            const req = {
                user: {
                    id: 1,
                    roles: ['admin'],
                    permissions: [],
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });

        it('should deny access without required role', () => {
            const middleware = requireRole('admin');
            const req = {
                user: {
                    id: 1,
                    roles: ['user'],
                    permissions: [],
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('FORBIDDEN');
        });

        it('should deny access for unauthenticated user', () => {
            const middleware = requireRole('user');
            const req = {};
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should allow access with any of multiple roles', () => {
            const middleware = requireRole('admin', 'moderator');
            const req = {
                user: {
                    id: 1,
                    roles: ['moderator'],
                    permissions: [],
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });
    });

    describe('requireOwnership', () => {
        it('should allow access for resource owner', () => {
            const middleware = requireOwnership('id');
            const req = {
                user: {
                    id: 5,
                    roles: ['user'],
                    permissions: [],
                },
                params: {
                    id: '5',
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });

        it('should allow admin access to any resource', () => {
            const middleware = requireOwnership('id');
            const req = {
                user: {
                    id: 1,
                    roles: ['admin'],
                    permissions: [],
                },
                params: {
                    id: '5',
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });

        it('should deny access for non-owner', () => {
            const middleware = requireOwnership('id');
            const req = {
                user: {
                    id: 1,
                    roles: ['user'],
                    permissions: [],
                },
                params: {
                    id: '5',
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('FORBIDDEN');
        });

        it('should deny access for unauthenticated user', () => {
            const middleware = requireOwnership('id');
            const req = {
                params: { id: '5' },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should use custom param name', () => {
            const middleware = requireOwnership('userId');
            const req = {
                user: {
                    id: 5,
                    roles: ['user'],
                    permissions: [],
                },
                params: {
                    userId: '5',
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });
    });

    describe('requirePermissionOrOwnership', () => {
        it('should allow access with permission', () => {
            const middleware = requirePermissionOrOwnership('users:read', 'id');
            const req = {
                user: {
                    id: 1,
                    roles: ['moderator'],
                    permissions: ['users:read'],
                },
                params: {
                    id: '5',
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });

        it('should allow access as owner with _own permission', () => {
            const middleware = requirePermissionOrOwnership('users:read', 'id');
            const req = {
                user: {
                    id: 5,
                    roles: ['user'],
                    permissions: ['users:read_own'],
                },
                params: {
                    id: '5',
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });

        it('should allow admin access', () => {
            const middleware = requirePermissionOrOwnership('users:read', 'id');
            const req = {
                user: {
                    id: 1,
                    roles: ['admin'],
                    permissions: [],
                },
                params: {
                    id: '5',
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith();
        });

        it('should deny access without permission or ownership', () => {
            const middleware = requirePermissionOrOwnership('users:read', 'id');
            const req = {
                user: {
                    id: 1,
                    roles: ['user'],
                    permissions: ['users:read_own'],
                },
                params: {
                    id: '5',
                },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
            const error = next.mock.calls[0][0];
            expect(error.code).toBe('FORBIDDEN');
        });

        it('should deny access for unauthenticated user', () => {
            const middleware = requirePermissionOrOwnership('users:read', 'id');
            const req = {
                params: { id: '5' },
            };
            const res = {};
            const next = jest.fn();

            middleware(req, res, next);

            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });
    });
});

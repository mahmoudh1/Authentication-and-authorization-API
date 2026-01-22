const { AppError } = require('./errorHandler');

const requirePermission = (...requiredPermissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
        }

        if (req.user.roles.includes('admin')) {
            return next();
        }

        const hasPermission = requiredPermissions.some((permission) => req.user.permissions.includes(permission));

        if (!hasPermission) {
            return next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
        }

        next();
    };
};

const requireRole = (...requiredRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
        }

        const hasRole = requiredRoles.some((role) => req.user.roles.includes(role));

        if (!hasRole) {
            return next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
        }

        next();
    };
};

const requireOwnership = (paramName = 'id') => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
        }

        if (req.user.roles.includes('admin')) {
            return next();
        }

        const resourceId = parseInt(req.params[paramName], 10);

        if (resourceId !== req.user.id) {
            return next(new AppError('Access denied', 403, 'FORBIDDEN'));
        }

        next();
    };
};

const requirePermissionOrOwnership = (permission, paramName = 'id') => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
        }

        if (req.user.roles.includes('admin')) {
            return next();
        }

        if (req.user.permissions.includes(permission)) {
            return next();
        }

        const resourceId = parseInt(req.params[paramName], 10);
        const ownPermission = permission.replace(':read', ':read_own').replace(':update', ':update_own');

        if (resourceId === req.user.id && req.user.permissions.includes(ownPermission)) {
            return next();
        }

        return next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
    };
};

module.exports = {
    requirePermission,
    requireRole,
    requireOwnership,
    requirePermissionOrOwnership,
};

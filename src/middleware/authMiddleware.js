const { verifyAccessToken } = require('../services/tokenService');
const User = require('../models/User');
const { AppError } = require('./errorHandler');

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError('No token provided', 401, 'TOKEN_MISSING');
        }

        const token = authHeader.split(' ')[1];
        const decoded = verifyAccessToken(token);

        const user = User.findById(decoded.sub);

        if (!user) {
            throw new AppError('User not found', 401, 'USER_NOT_FOUND');
        }

        if (!user.is_active) {
            throw new AppError('Account is disabled', 403, 'ACCOUNT_DISABLED');
        }

        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            throw new AppError('Account is temporarily locked', 423, 'ACCOUNT_LOCKED');
        }

        const roles = User.getRoles(user.id);
        const permissions = User.getPermissions(user.id);

        req.user = {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            roles: roles.map((r) => r.name),
            permissions: permissions.map((p) => p.name),
        };

        next();
    } catch (error) {
        if (error.code === 'TOKEN_EXPIRED') {
            return next(new AppError('Access token has expired', 401, 'TOKEN_EXPIRED'));
        }
        if (error.code === 'TOKEN_INVALID') {
            return next(new AppError('Invalid access token', 401, 'TOKEN_INVALID'));
        }
        next(error);
    }
};

const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.split(' ')[1];
        const decoded = verifyAccessToken(token);

        const user = User.findById(decoded.sub);

        if (user && user.is_active) {
            const roles = User.getRoles(user.id);
            const permissions = User.getPermissions(user.id);

            req.user = {
                id: user.id,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                roles: roles.map((r) => r.name),
                permissions: permissions.map((p) => p.name),
            };
        }

        next();
    } catch (error) {
        next();
    }
};

module.exports = {
    authenticate,
    optionalAuth,
};

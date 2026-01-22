const User = require('../models/User');
const Role = require('../models/Role');
const { hashPassword, verifyPassword } = require('../utils/passwordUtils');
const { generateAccessToken, generateRefreshToken, rotateRefreshToken, revokeRefreshToken } = require('./tokenService');
const encryption = require('../utils/encryption');
const { AppError } = require('../middleware/errorHandler');

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000;

const register = async (userData) => {
    const { email, password, firstName, lastName, phone } = userData;

    const existingUser = User.findByEmail(email);
    if (existingUser) {
        throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');
    }

    const hashedPassword = await hashPassword(password);

    let phoneEncrypted = null;
    let encryptionIv = null;

    if (phone) {
        const encrypted = encryption.encrypt(phone);
        phoneEncrypted = JSON.stringify({ data: encrypted.data, authTag: encrypted.authTag });
        encryptionIv = encrypted.iv;
    }

    const user = User.create({
        email,
        password: hashedPassword,
        firstName,
        lastName,
        phoneEncrypted,
        encryptionIv,
    });

    const userRole = Role.findByName('user');
    if (userRole) {
        User.assignRole(user.id, userRole.id);
    }

    const roles = User.getRoles(user.id);
    const accessToken = generateAccessToken(user, roles);
    const refreshToken = await generateRefreshToken(user.id);

    return {
        user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            roles: roles.map((r) => r.name),
        },
        accessToken,
        refreshToken,
    };
};

const login = async (email, password, deviceInfo = null, ipAddress = null) => {
    const user = User.findByEmail(email);

    if (!user) {
        throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.is_active) {
        throw new AppError('Account is disabled', 403, 'ACCOUNT_DISABLED');
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
        const remainingTime = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
        throw new AppError(`Account locked. Try again in ${remainingTime} minutes`, 423, 'ACCOUNT_LOCKED');
    }

    const isValidPassword = await verifyPassword(password, user.password);

    if (!isValidPassword) {
        User.incrementFailedAttempts(user.id);

        const updatedUser = User.findById(user.id);
        if (updatedUser.failed_login_attempts >= MAX_FAILED_ATTEMPTS) {
            const lockUntil = new Date(Date.now() + LOCKOUT_DURATION).toISOString();
            User.lockAccount(user.id, lockUntil);
            throw new AppError('Account locked due to too many failed attempts', 423, 'ACCOUNT_LOCKED');
        }

        throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    User.resetFailedAttempts(user.id);

    const roles = User.getRoles(user.id);
    const accessToken = generateAccessToken(user, roles);
    const refreshToken = await generateRefreshToken(user.id, deviceInfo, ipAddress);

    return {
        user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            roles: roles.map((r) => r.name),
        },
        accessToken,
        refreshToken,
    };
};

const refreshTokens = async (oldRefreshToken, deviceInfo = null, ipAddress = null) => {
    const tokenRecord = require('../models/RefreshToken').findByToken(oldRefreshToken);

    if (!tokenRecord) {
        throw new AppError('Invalid refresh token', 401, 'REFRESH_TOKEN_INVALID');
    }

    const user = User.findById(tokenRecord.user_id);

    if (!user || !user.is_active) {
        throw new AppError('User not found or disabled', 401, 'USER_NOT_FOUND');
    }

    const newRefreshToken = await rotateRefreshToken(oldRefreshToken, user.id, deviceInfo, ipAddress);

    const roles = User.getRoles(user.id);
    const accessToken = generateAccessToken(user, roles);

    return {
        user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            roles: roles.map((r) => r.name),
        },
        accessToken,
        refreshToken: newRefreshToken,
    };
};

const logout = (refreshToken) => {
    return revokeRefreshToken(refreshToken);
};

const getCurrentUser = (userId) => {
    const user = User.findById(userId);

    if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const roles = User.getRoles(userId);
    const permissions = User.getPermissions(userId);

    let phone = null;
    if (user.phone_encrypted && user.encryption_iv) {
        const encryptedData = JSON.parse(user.phone_encrypted);
        encryptedData.iv = user.encryption_iv;
        phone = encryption.decrypt(encryptedData);
    }

    return {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone,
        isActive: !!user.is_active,
        emailVerifiedAt: user.email_verified_at,
        lastLoginAt: user.last_login_at,
        createdAt: user.created_at,
        roles: roles.map((r) => ({ id: r.id, name: r.name })),
        permissions: permissions.map((p) => p.name),
    };
};

module.exports = {
    register,
    login,
    refreshTokens,
    logout,
    getCurrentUser,
};

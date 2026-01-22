const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');
const RefreshToken = require('../models/RefreshToken');

const generateAccessToken = (user, roles = []) => {
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
            roles: roles.map((r) => r.name),
            type: 'access',
        },
        config.jwt.accessSecret,
        {
            expiresIn: config.jwt.accessExpiry,
        }
    );
};

const generateRefreshToken = async (userId, deviceInfo = null, ipAddress = null) => {
    const token = uuidv4();
    const tokenFamily = uuidv4();

    const expiresAt = new Date();
    const daysMatch = config.jwt.refreshExpiry.match(/(\d+)d/);
    if (daysMatch) {
        expiresAt.setDate(expiresAt.getDate() + parseInt(daysMatch[1], 10));
    } else {
        expiresAt.setDate(expiresAt.getDate() + 7);
    }

    await RefreshToken.create({
        userId,
        token,
        tokenFamily,
        expiresAt: expiresAt.toISOString(),
        deviceInfo,
        ipAddress,
    });

    return token;
};

const verifyAccessToken = (token) => {
    try {
        return jwt.verify(token, config.jwt.accessSecret);
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            const err = new Error('Access token has expired');
            err.code = 'TOKEN_EXPIRED';
            throw err;
        }
        const err = new Error('Invalid access token');
        err.code = 'TOKEN_INVALID';
        throw err;
    }
};

const rotateRefreshToken = async (oldToken, userId, deviceInfo = null, ipAddress = null) => {
    const oldTokenRecord = RefreshToken.findByToken(oldToken);

    if (!oldTokenRecord) {
        const err = new Error('Invalid refresh token');
        err.code = 'REFRESH_TOKEN_INVALID';
        throw err;
    }

    if (oldTokenRecord.revoked_at) {
        RefreshToken.revokeByFamily(oldTokenRecord.token_family, 'suspicious');
        const err = new Error('Token reuse detected');
        err.code = 'TOKEN_REUSED';
        throw err;
    }

    const expiresAt = new Date(oldTokenRecord.expires_at);
    if (expiresAt < new Date()) {
        const err = new Error('Refresh token has expired');
        err.code = 'REFRESH_TOKEN_EXPIRED';
        throw err;
    }

    RefreshToken.revoke(oldTokenRecord.id, 'rotation');

    const newToken = uuidv4();
    const newExpiresAt = new Date();
    const daysMatch = config.jwt.refreshExpiry.match(/(\d+)d/);
    if (daysMatch) {
        newExpiresAt.setDate(newExpiresAt.getDate() + parseInt(daysMatch[1], 10));
    } else {
        newExpiresAt.setDate(newExpiresAt.getDate() + 7);
    }

    await RefreshToken.create({
        userId,
        token: newToken,
        tokenFamily: oldTokenRecord.token_family,
        expiresAt: newExpiresAt.toISOString(),
        deviceInfo,
        ipAddress,
    });

    return newToken;
};

const revokeRefreshToken = (token) => {
    return RefreshToken.revokeByToken(token, 'logout');
};

const revokeAllUserTokens = (userId) => {
    return RefreshToken.revokeAllForUser(userId, 'logout_all');
};

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    verifyAccessToken,
    rotateRefreshToken,
    revokeRefreshToken,
    revokeAllUserTokens,
};

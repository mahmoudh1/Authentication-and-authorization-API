const authService = require('../services/authService');
const { successResponse, errorResponse } = require('../utils/responseHelper');

const register = async (req, res, next) => {
    try {
        const { email, password, firstName, lastName, phone } = req.body;

        const result = await authService.register({
            email,
            password,
            firstName,
            lastName,
            phone,
        });

        return successResponse(res, result, 201);
    } catch (error) {
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const deviceInfo = req.headers['user-agent'];
        const ipAddress = req.ip;

        const result = await authService.login(email, password, deviceInfo, ipAddress);

        return successResponse(res, result, 200);
    } catch (error) {
        next(error);
    }
};

const refreshToken = async (req, res, next) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return errorResponse(res, 'Refresh token is required', 400, 'VALIDATION_ERROR');
        }

        const deviceInfo = req.headers['user-agent'];
        const ipAddress = req.ip;

        const result = await authService.refreshTokens(refreshToken, deviceInfo, ipAddress);

        return successResponse(res, result, 200);
    } catch (error) {
        next(error);
    }
};

const logout = async (req, res, next) => {
    try {
        const { refreshToken } = req.body;

        if (refreshToken) {
            authService.logout(refreshToken);
        }

        return successResponse(res, { message: 'Logged out successfully' }, 200);
    } catch (error) {
        next(error);
    }
};

const me = async (req, res, next) => {
    try {
        const user = authService.getCurrentUser(req.user.id);
        return successResponse(res, user, 200);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    register,
    login,
    refreshToken,
    logout,
    me,
};

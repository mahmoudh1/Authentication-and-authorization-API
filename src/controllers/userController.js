const userService = require('../services/userService');
const { successResponse, paginatedResponse } = require('../utils/responseHelper');

const getAllUsers = async (req, res, next) => {
    try {
        const { page = 1, limit = 20, isActive } = req.query;

        const result = userService.getAllUsers({
            page: parseInt(page, 10),
            limit: parseInt(limit, 10),
            isActive: isActive !== undefined ? isActive === 'true' : undefined,
        });

        return paginatedResponse(res, result.users, {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
        });
    } catch (error) {
        next(error);
    }
};

const getUserById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const user = userService.getUserById(parseInt(id, 10));
        return successResponse(res, user);
    } catch (error) {
        next(error);
    }
};

const createUser = async (req, res, next) => {
    try {
        const userData = req.body;
        const user = await userService.createUser(userData);
        return successResponse(res, user, 201);
    } catch (error) {
        next(error);
    }
};

const updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userData = req.body;
        const user = await userService.updateUser(parseInt(id, 10), userData);
        return successResponse(res, user);
    } catch (error) {
        next(error);
    }
};

const deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        userService.deleteUser(parseInt(id, 10));
        return successResponse(res, { message: 'User deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const getUserRoles = async (req, res, next) => {
    try {
        const { id } = req.params;
        const roles = userService.getUserRoles(parseInt(id, 10));
        return successResponse(res, roles);
    } catch (error) {
        next(error);
    }
};

const assignRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { roleId } = req.body;
        const roles = userService.assignRoleToUser(parseInt(id, 10), parseInt(roleId, 10), req.user?.id);
        return successResponse(res, roles);
    } catch (error) {
        next(error);
    }
};

const removeRole = async (req, res, next) => {
    try {
        const { id, roleId } = req.params;
        const roles = userService.removeRoleFromUser(parseInt(id, 10), parseInt(roleId, 10));
        return successResponse(res, roles);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    getUserRoles,
    assignRole,
    removeRole,
};

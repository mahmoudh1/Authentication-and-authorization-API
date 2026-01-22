const roleService = require('../services/roleService');
const { successResponse } = require('../utils/responseHelper');

const getAllRoles = async (req, res, next) => {
    try {
        const roles = roleService.getAllRoles();
        return successResponse(res, roles);
    } catch (error) {
        next(error);
    }
};

const getRoleById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const role = roleService.getRoleById(parseInt(id, 10));
        return successResponse(res, role);
    } catch (error) {
        next(error);
    }
};

const createRole = async (req, res, next) => {
    try {
        const roleData = req.body;
        const role = roleService.createRole(roleData);
        return successResponse(res, role, 201);
    } catch (error) {
        next(error);
    }
};

const updateRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        const roleData = req.body;
        const role = roleService.updateRole(parseInt(id, 10), roleData);
        return successResponse(res, role);
    } catch (error) {
        next(error);
    }
};

const deleteRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        roleService.deleteRole(parseInt(id, 10));
        return successResponse(res, { message: 'Role deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const getRolePermissions = async (req, res, next) => {
    try {
        const { id } = req.params;
        const permissions = roleService.getRolePermissions(parseInt(id, 10));
        return successResponse(res, permissions);
    } catch (error) {
        next(error);
    }
};

const addPermission = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { permissionId } = req.body;
        const permissions = roleService.addPermissionToRole(parseInt(id, 10), parseInt(permissionId, 10));
        return successResponse(res, permissions);
    } catch (error) {
        next(error);
    }
};

const removePermission = async (req, res, next) => {
    try {
        const { id, permissionId } = req.params;
        const permissions = roleService.removePermissionFromRole(parseInt(id, 10), parseInt(permissionId, 10));
        return successResponse(res, permissions);
    } catch (error) {
        next(error);
    }
};

const getAllPermissions = async (req, res, next) => {
    try {
        const permissions = roleService.getAllPermissions();
        return successResponse(res, permissions);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllRoles,
    getRoleById,
    createRole,
    updateRole,
    deleteRole,
    getRolePermissions,
    addPermission,
    removePermission,
    getAllPermissions,
};

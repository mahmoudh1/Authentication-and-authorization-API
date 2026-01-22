const Role = require('../models/Role');
const Permission = require('../models/Permission');
const { AppError } = require('../middleware/errorHandler');

const getAllRoles = () => {
    return Role.findAll();
};

const getRoleById = (id) => {
    const role = Role.findById(id);

    if (!role) {
        throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    const permissions = Role.getPermissions(id);

    return {
        ...role,
        permissions: permissions.map((p) => ({ id: p.id, name: p.name, resource: p.resource, action: p.action })),
    };
};

const createRole = (roleData) => {
    const { name, description } = roleData;

    const existingRole = Role.findByName(name);
    if (existingRole) {
        throw new AppError('Role already exists', 409, 'ROLE_EXISTS');
    }

    return Role.create({ name, description });
};

const updateRole = (id, roleData) => {
    const role = Role.findById(id);

    if (!role) {
        throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    if (role.is_system_role) {
        throw new AppError('Cannot modify system role', 403, 'FORBIDDEN');
    }

    return Role.update(id, roleData);
};

const deleteRole = (id) => {
    const role = Role.findById(id);

    if (!role) {
        throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    if (role.is_system_role) {
        throw new AppError('Cannot delete system role', 403, 'FORBIDDEN');
    }

    return Role.delete(id);
};

const getRolePermissions = (roleId) => {
    const role = Role.findById(roleId);

    if (!role) {
        throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    return Role.getPermissions(roleId);
};

const addPermissionToRole = (roleId, permissionId) => {
    const role = Role.findById(roleId);
    if (!role) {
        throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    const permission = Permission.findById(permissionId);
    if (!permission) {
        throw new AppError('Permission not found', 404, 'PERMISSION_NOT_FOUND');
    }

    Role.addPermission(roleId, permissionId);
    return Role.getPermissions(roleId);
};

const removePermissionFromRole = (roleId, permissionId) => {
    const role = Role.findById(roleId);
    if (!role) {
        throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    Role.removePermission(roleId, permissionId);
    return Role.getPermissions(roleId);
};

const getAllPermissions = () => {
    return Permission.findAll();
};

module.exports = {
    getAllRoles,
    getRoleById,
    createRole,
    updateRole,
    deleteRole,
    getRolePermissions,
    addPermissionToRole,
    removePermissionFromRole,
    getAllPermissions,
};

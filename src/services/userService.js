const User = require('../models/User');
const Role = require('../models/Role');
const { hashPassword } = require('../utils/passwordUtils');
const encryption = require('../utils/encryption');
const { AppError } = require('../middleware/errorHandler');

const getAllUsers = (options = {}) => {
    return User.findAll(options);
};

const getUserById = (id) => {
    const user = User.findById(id);

    if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const roles = User.getRoles(id);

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
        updatedAt: user.updated_at,
        roles: roles.map((r) => ({ id: r.id, name: r.name })),
    };
};

const createUser = async (userData) => {
    const { email, password, firstName, lastName, phone, roleIds } = userData;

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

    if (roleIds && roleIds.length > 0) {
        for (const roleId of roleIds) {
            const role = Role.findById(roleId);
            if (role) {
                User.assignRole(user.id, roleId);
            }
        }
    } else {
        const userRole = Role.findByName('user');
        if (userRole) {
            User.assignRole(user.id, userRole.id);
        }
    }

    return getUserById(user.id);
};

const updateUser = async (id, userData) => {
    const user = User.findById(id);

    if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const updateData = {};

    if (userData.firstName !== undefined) {
        updateData.firstName = userData.firstName;
    }

    if (userData.lastName !== undefined) {
        updateData.lastName = userData.lastName;
    }

    if (userData.phone !== undefined) {
        if (userData.phone) {
            const encrypted = encryption.encrypt(userData.phone);
            updateData.phoneEncrypted = JSON.stringify({ data: encrypted.data, authTag: encrypted.authTag });
            updateData.encryptionIv = encrypted.iv;
        } else {
            updateData.phoneEncrypted = null;
            updateData.encryptionIv = null;
        }
    }

    if (userData.isActive !== undefined) {
        updateData.isActive = userData.isActive ? 1 : 0;
    }

    if (userData.password !== undefined) {
        updateData.password = await hashPassword(userData.password);
        updateData.passwordChangedAt = new Date().toISOString();
    }

    User.update(id, updateData);

    return getUserById(id);
};

const deleteUser = (id) => {
    const user = User.findById(id);

    if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    return User.delete(id);
};

const getUserRoles = (userId) => {
    const user = User.findById(userId);

    if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    return User.getRoles(userId);
};

const assignRoleToUser = (userId, roleId, assignedBy = null) => {
    const user = User.findById(userId);
    if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const role = Role.findById(roleId);
    if (!role) {
        throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
    }

    User.assignRole(userId, roleId, assignedBy);
    return User.getRoles(userId);
};

const removeRoleFromUser = (userId, roleId) => {
    const user = User.findById(userId);
    if (!user) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    User.removeRole(userId, roleId);
    return User.getRoles(userId);
};

module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    getUserRoles,
    assignRoleToUser,
    removeRoleFromUser,
};

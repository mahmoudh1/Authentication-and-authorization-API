const express = require('express');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/authMiddleware');
const { requirePermission, requirePermissionOrOwnership } = require('../middleware/rbacMiddleware');
const { userValidation } = require('../middleware/validator');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('users:read'), userValidation.list, userController.getAllUsers);

router.get('/:id', requirePermissionOrOwnership('users:read', 'id'), userValidation.getById, userController.getUserById);

router.post('/', requirePermission('users:create'), userValidation.create, userController.createUser);

router.put('/:id', requirePermissionOrOwnership('users:update', 'id'), userValidation.update, userController.updateUser);

router.delete('/:id', requirePermission('users:delete'), userValidation.getById, userController.deleteUser);

router.get('/:id/roles', requirePermission('users:read'), userValidation.getById, userController.getUserRoles);

router.post('/:id/roles', requirePermission('roles:manage'), userValidation.assignRole, userController.assignRole);

router.delete('/:id/roles/:roleId', requirePermission('roles:manage'), userValidation.removeRole, userController.removeRole);

module.exports = router;

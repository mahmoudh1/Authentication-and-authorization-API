const express = require('express');
const roleController = require('../controllers/roleController');
const { authenticate } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/rbacMiddleware');
const { roleValidation } = require('../middleware/validator');

const router = express.Router();

router.use(authenticate);
router.use(requirePermission('roles:manage'));

router.get('/', roleController.getAllRoles);

router.get('/permissions', roleController.getAllPermissions);

router.get('/:id', roleValidation.getById, roleController.getRoleById);

router.post('/', roleValidation.create, roleController.createRole);

router.put('/:id', roleValidation.update, roleController.updateRole);

router.delete('/:id', roleValidation.getById, roleController.deleteRole);

router.get('/:id/permissions', roleValidation.getById, roleController.getRolePermissions);

router.post('/:id/permissions', roleValidation.addPermission, roleController.addPermission);

router.delete('/:id/permissions/:permissionId', roleValidation.removePermission, roleController.removePermission);

module.exports = router;

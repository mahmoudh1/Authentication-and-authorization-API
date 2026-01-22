const { body, param, query, validationResult } = require('express-validator');
const { errorResponse } = require('../utils/responseHelper');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return errorResponse(
            res,
            'Validation failed',
            400,
            'VALIDATION_ERROR',
            errors.array().map((err) => ({
                field: err.path,
                message: err.msg,
            }))
        );
    }
    next();
};

const authValidation = {
    register: [
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters')
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
            .withMessage('Password must contain uppercase, lowercase, number, and special character'),
        body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters').escape(),
        body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters').escape(),
        body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
        validate,
    ],

    login: [
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('password').notEmpty().withMessage('Password is required'),
        validate,
    ],

    refreshToken: [body('refreshToken').notEmpty().withMessage('Refresh token is required'), validate],
};

const userValidation = {
    create: [
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters')
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
            .withMessage('Password must contain uppercase, lowercase, number, and special character'),
        body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters').escape(),
        body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters').escape(),
        body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
        body('roleIds').optional().isArray().withMessage('Role IDs must be an array'),
        validate,
    ],

    update: [
        param('id').isInt().withMessage('Valid user ID is required'),
        body('firstName').optional().trim().isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters').escape(),
        body('lastName').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters').escape(),
        body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
        body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
        validate,
    ],

    getById: [param('id').isInt().withMessage('Valid user ID is required'), validate],

    list: [
        query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
        query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
        query('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
        validate,
    ],

    assignRole: [
        param('id').isInt().withMessage('Valid user ID is required'),
        body('roleId').isInt().withMessage('Valid role ID is required'),
        validate,
    ],

    removeRole: [
        param('id').isInt().withMessage('Valid user ID is required'),
        param('roleId').isInt().withMessage('Valid role ID is required'),
        validate,
    ],
};

const roleValidation = {
    create: [
        body('name')
            .trim()
            .isLength({ min: 2, max: 50 })
            .withMessage('Role name must be 2-50 characters')
            .matches(/^[a-z_]+$/)
            .withMessage('Role name must be lowercase letters and underscores only'),
        body('description').optional().trim().isLength({ max: 255 }).withMessage('Description must be less than 255 characters'),
        validate,
    ],

    update: [
        param('id').isInt().withMessage('Valid role ID is required'),
        body('name')
            .optional()
            .trim()
            .isLength({ min: 2, max: 50 })
            .withMessage('Role name must be 2-50 characters')
            .matches(/^[a-z_]+$/)
            .withMessage('Role name must be lowercase letters and underscores only'),
        body('description').optional().trim().isLength({ max: 255 }).withMessage('Description must be less than 255 characters'),
        validate,
    ],

    getById: [param('id').isInt().withMessage('Valid role ID is required'), validate],

    addPermission: [
        param('id').isInt().withMessage('Valid role ID is required'),
        body('permissionId').isInt().withMessage('Valid permission ID is required'),
        validate,
    ],

    removePermission: [
        param('id').isInt().withMessage('Valid role ID is required'),
        param('permissionId').isInt().withMessage('Valid permission ID is required'),
        validate,
    ],
};

module.exports = {
    validate,
    authValidation,
    userValidation,
    roleValidation,
};

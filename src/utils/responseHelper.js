const successResponse = (res, data, statusCode = 200, meta = {}) => {
    return res.status(statusCode).json({
        success: true,
        data,
        meta: {
            timestamp: new Date().toISOString(),
            ...meta,
        },
    });
};

const errorResponse = (res, message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) => {
    const response = {
        success: false,
        error: {
            code,
            message,
        },
        meta: {
            timestamp: new Date().toISOString(),
        },
    };

    if (details) {
        response.error.details = details;
    }

    return res.status(statusCode).json(response);
};

const paginatedResponse = (res, data, pagination) => {
    return res.status(200).json({
        success: true,
        data,
        meta: {
            timestamp: new Date().toISOString(),
            pagination: {
                page: pagination.page,
                limit: pagination.limit,
                total: pagination.total,
                totalPages: pagination.totalPages,
            },
        },
    });
};

module.exports = {
    successResponse,
    errorResponse,
    paginatedResponse,
};

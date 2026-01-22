const { successResponse, errorResponse, paginatedResponse } = require('../../../src/utils/responseHelper');

describe('Response Helper', () => {
    let mockRes;

    beforeEach(() => {
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
    });

    describe('successResponse', () => {
        it('should return success response with default status 200', () => {
            const data = { id: 1, name: 'Test' };
            successResponse(mockRes, data);

            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: data,
                    meta: expect.objectContaining({
                        timestamp: expect.any(String),
                    }),
                })
            );
        });

        it('should return success response with custom status code', () => {
            const data = { id: 1 };
            successResponse(mockRes, data, 201);

            expect(mockRes.status).toHaveBeenCalledWith(201);
        });

        it('should include additional meta data', () => {
            const data = { id: 1 };
            const meta = { version: '1.0' };
            successResponse(mockRes, data, 200, meta);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    meta: expect.objectContaining({
                        timestamp: expect.any(String),
                        version: '1.0',
                    }),
                })
            );
        });

        it('should handle null data', () => {
            successResponse(mockRes, null);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: null,
                })
            );
        });

        it('should handle array data', () => {
            const data = [{ id: 1 }, { id: 2 }];
            successResponse(mockRes, data);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: data,
                })
            );
        });
    });

    describe('errorResponse', () => {
        it('should return error response with default status 500', () => {
            errorResponse(mockRes, 'Something went wrong');

            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    error: expect.objectContaining({
                        code: 'INTERNAL_ERROR',
                        message: 'Something went wrong',
                    }),
                })
            );
        });

        it('should return error response with custom status and code', () => {
            errorResponse(mockRes, 'Not found', 404, 'NOT_FOUND');

            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.objectContaining({
                        code: 'NOT_FOUND',
                        message: 'Not found',
                    }),
                })
            );
        });

        it('should include error details when provided', () => {
            const details = [{ field: 'email', message: 'Invalid email' }];
            errorResponse(mockRes, 'Validation failed', 400, 'VALIDATION_ERROR', details);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.objectContaining({
                        details: details,
                    }),
                })
            );
        });

        it('should not include details when null', () => {
            errorResponse(mockRes, 'Error', 400, 'ERROR', null);

            const call = mockRes.json.mock.calls[0][0];
            expect(call.error).not.toHaveProperty('details');
        });

        it('should include timestamp in meta', () => {
            errorResponse(mockRes, 'Error');

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    meta: expect.objectContaining({
                        timestamp: expect.any(String),
                    }),
                })
            );
        });
    });

    describe('paginatedResponse', () => {
        it('should return paginated response', () => {
            const data = [{ id: 1 }, { id: 2 }];
            const pagination = { page: 1, limit: 10, total: 100, totalPages: 10 };

            paginatedResponse(mockRes, data, pagination);

            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    data: data,
                    meta: expect.objectContaining({
                        pagination: {
                            page: 1,
                            limit: 10,
                            total: 100,
                            totalPages: 10,
                        },
                    }),
                })
            );
        });

        it('should handle empty data array', () => {
            const pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };

            paginatedResponse(mockRes, [], pagination);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: [],
                    meta: expect.objectContaining({
                        pagination: expect.objectContaining({
                            total: 0,
                        }),
                    }),
                })
            );
        });

        it('should include timestamp in meta', () => {
            const pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };

            paginatedResponse(mockRes, [], pagination);

            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    meta: expect.objectContaining({
                        timestamp: expect.any(String),
                    }),
                })
            );
        });
    });
});

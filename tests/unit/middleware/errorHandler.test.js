const { AppError, errorHandler } = require('../../../src/middleware/errorHandler');

describe('Error Handler', () => {
    describe('AppError', () => {
        it('should create operational error with message and status', () => {
            const error = new AppError('Not found', 404, 'NOT_FOUND');

            expect(error.message).toBe('Not found');
            expect(error.statusCode).toBe(404);
            expect(error.code).toBe('NOT_FOUND');
            expect(error.isOperational).toBe(true);
        });

        it('should be instance of Error', () => {
            const error = new AppError('Test', 400, 'TEST');

            expect(error).toBeInstanceOf(Error);
            expect(error).toBeInstanceOf(AppError);
        });

        it('should have stack trace', () => {
            const error = new AppError('Test', 400, 'TEST');

            expect(error.stack).toBeDefined();
        });
    });

    describe('errorHandler middleware', () => {
        let mockRes;
        let mockReq;
        let mockNext;

        beforeEach(() => {
            mockRes = {
                status: jest.fn().mockReturnThis(),
                json: jest.fn().mockReturnThis(),
            };
            mockReq = {
                originalUrl: '/test',
                method: 'GET',
                ip: '127.0.0.1',
            };
            mockNext = jest.fn();
        });

        it('should handle operational error', () => {
            const error = new AppError('Resource not found', 404, 'NOT_FOUND');

            errorHandler(error, mockReq, mockRes, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: false,
                    error: expect.objectContaining({
                        message: 'Resource not found',
                        code: 'NOT_FOUND',
                    }),
                })
            );
        });

        it('should default to 500 for errors without statusCode', () => {
            const error = new Error('Unknown error');

            errorHandler(error, mockReq, mockRes, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(500);
        });

        it('should not include stack trace for operational errors in non-development mode', () => {
            const error = new AppError('Test error', 400, 'TEST');

            errorHandler(error, mockReq, mockRes, mockNext);

            const response = mockRes.json.mock.calls[0][0];
            expect(response.error.stack).toBeUndefined();
        });

        it('should handle non-operational errors', () => {
            const error = new Error('Database connection failed');
            error.isOperational = false;

            errorHandler(error, mockReq, mockRes, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(500);
            const response = mockRes.json.mock.calls[0][0];
            expect(response.error.message).toBe('Something went wrong');
            expect(response.error.code).toBe('INTERNAL_ERROR');
        });

        it('should include timestamp in response', () => {
            const error = new AppError('Test', 400, 'TEST');

            errorHandler(error, mockReq, mockRes, mockNext);

            const response = mockRes.json.mock.calls[0][0];
            expect(response.meta.timestamp).toBeDefined();
        });

        it('should handle error with user in request', () => {
            const error = new AppError('Test', 400, 'TEST');
            mockReq.user = { id: 123 };

            errorHandler(error, mockReq, mockRes, mockNext);

            expect(mockRes.status).toHaveBeenCalledWith(400);
        });

        it('should set success to false', () => {
            const error = new AppError('Test', 400, 'TEST');

            errorHandler(error, mockReq, mockRes, mockNext);

            const response = mockRes.json.mock.calls[0][0];
            expect(response.success).toBe(false);
        });

        it('should use default error code for errors without code', () => {
            const error = new Error('Some error');
            error.isOperational = true;

            errorHandler(error, mockReq, mockRes, mockNext);

            const response = mockRes.json.mock.calls[0][0];
            expect(response.error.code).toBe('INTERNAL_ERROR');
        });
    });
});

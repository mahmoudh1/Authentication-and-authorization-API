const app = require('./src/app');
const config = require('./src/config');
const { initializeDatabase, closeDatabase } = require('./src/database/db');
const logger = require('./src/utils/logger');

const startServer = async () => {
    try {
        initializeDatabase();
        logger.info('Database initialized successfully');

        app.listen(config.port, config.host, () => {
            logger.info(`Server running on http://${config.host}:${config.port}`);
            logger.info(`Environment: ${config.env}`);
            logger.info('API endpoints:');
            logger.info('  POST   /api/v1/auth/register');
            logger.info('  POST   /api/v1/auth/login');
            logger.info('  POST   /api/v1/auth/refresh-token');
            logger.info('  POST   /api/v1/auth/logout');
            logger.info('  GET    /api/v1/auth/me');
            logger.info('  GET    /api/v1/users');
            logger.info('  GET    /api/v1/roles');
            logger.info('  GET    /health');
        });
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
};

process.on('SIGTERM', () => {
    logger.info('SIGTERM received. Shutting down gracefully...');
    closeDatabase();
    process.exit(0);
});

process.on('SIGINT', () => {
    logger.info('SIGINT received. Shutting down gracefully...');
    closeDatabase();
    process.exit(0);
});

process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    closeDatabase();
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

startServer();

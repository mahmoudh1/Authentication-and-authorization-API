const { hashPassword, verifyPassword } = require('../../../src/utils/passwordUtils');

describe('Password Utilities', () => {
    describe('hashPassword', () => {
        it('should hash a password', async () => {
            const password = 'MySecurePassword123!';
            const hash = await hashPassword(password);

            expect(hash).toBeDefined();
            expect(hash).not.toBe(password);
            expect(hash.startsWith('$2b$')).toBe(true);
        });

        it('should generate different hashes for same password', async () => {
            const password = 'MySecurePassword123!';
            const hash1 = await hashPassword(password);
            const hash2 = await hashPassword(password);

            expect(hash1).not.toBe(hash2);
        });

        it('should handle empty password', async () => {
            const hash = await hashPassword('');
            expect(hash).toBeDefined();
            expect(hash.startsWith('$2b$')).toBe(true);
        });

        it('should handle very long passwords', async () => {
            const longPassword = 'a'.repeat(100);
            const hash = await hashPassword(longPassword);

            expect(hash).toBeDefined();
            expect(hash.startsWith('$2b$')).toBe(true);
        });

        it('should handle special characters in password', async () => {
            const password = '!@#$%^&*()_+-=[]{}|;:,.<>?';
            const hash = await hashPassword(password);

            expect(hash).toBeDefined();
            expect(hash.startsWith('$2b$')).toBe(true);
        });

        it('should handle unicode characters in password', async () => {
            const password = '密码пароль123';
            const hash = await hashPassword(password);

            expect(hash).toBeDefined();
            expect(hash.startsWith('$2b$')).toBe(true);
        });
    });

    describe('verifyPassword', () => {
        it('should verify correct password', async () => {
            const password = 'MySecurePassword123!';
            const hash = await hashPassword(password);
            const isValid = await verifyPassword(password, hash);

            expect(isValid).toBe(true);
        });

        it('should reject incorrect password', async () => {
            const password = 'MySecurePassword123!';
            const wrongPassword = 'WrongPassword456!';
            const hash = await hashPassword(password);
            const isValid = await verifyPassword(wrongPassword, hash);

            expect(isValid).toBe(false);
        });

        it('should reject similar but different password', async () => {
            const password = 'MySecurePassword123!';
            const similarPassword = 'MySecurePassword123';
            const hash = await hashPassword(password);
            const isValid = await verifyPassword(similarPassword, hash);

            expect(isValid).toBe(false);
        });

        it('should be case sensitive', async () => {
            const password = 'MySecurePassword123!';
            const differentCase = 'mysecurepassword123!';
            const hash = await hashPassword(password);
            const isValid = await verifyPassword(differentCase, hash);

            expect(isValid).toBe(false);
        });

        it('should handle empty password verification', async () => {
            const password = '';
            const hash = await hashPassword(password);
            const isValid = await verifyPassword(password, hash);

            expect(isValid).toBe(true);
        });

        it('should reject empty password against non-empty hash', async () => {
            const password = 'MySecurePassword123!';
            const hash = await hashPassword(password);
            const isValid = await verifyPassword('', hash);

            expect(isValid).toBe(false);
        });
    });

    describe('hash format', () => {
        it('should use bcrypt algorithm identifier', async () => {
            const hash = await hashPassword('test');
            expect(hash.startsWith('$2b$')).toBe(true);
        });

        it('should include cost factor in hash', async () => {
            const hash = await hashPassword('test');
            const parts = hash.split('$');
            expect(parts[2]).toBe('04');
        });
    });
});

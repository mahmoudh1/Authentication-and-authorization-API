const encryption = require('../../../src/utils/encryption');

describe('Encryption Utility', () => {
    describe('encrypt', () => {
        it('should encrypt plaintext and return encrypted object', () => {
            const plaintext = 'Hello, World!';
            const result = encryption.encrypt(plaintext);

            expect(result).toHaveProperty('iv');
            expect(result).toHaveProperty('authTag');
            expect(result).toHaveProperty('data');
            expect(result.iv).toHaveLength(24);
            expect(result.authTag).toHaveLength(32);
            expect(result.data).not.toBe(plaintext);
        });

        it('should return null for null input', () => {
            const result = encryption.encrypt(null);
            expect(result).toBeNull();
        });

        it('should return null for empty string', () => {
            const result = encryption.encrypt('');
            expect(result).toBeNull();
        });

        it('should generate different IVs for same plaintext', () => {
            const plaintext = 'Same text';
            const result1 = encryption.encrypt(plaintext);
            const result2 = encryption.encrypt(plaintext);

            expect(result1.iv).not.toBe(result2.iv);
            expect(result1.data).not.toBe(result2.data);
        });
    });

    describe('decrypt', () => {
        it('should decrypt encrypted data back to original plaintext', () => {
            const plaintext = 'Hello, World!';
            const encrypted = encryption.encrypt(plaintext);
            const decrypted = encryption.decrypt(encrypted);

            expect(decrypted).toBe(plaintext);
        });

        it('should handle special characters', () => {
            const plaintext = '!@#$%^&*()_+-=[]{}|;:,.<>?/~`"\'\\';
            const encrypted = encryption.encrypt(plaintext);
            const decrypted = encryption.decrypt(encrypted);

            expect(decrypted).toBe(plaintext);
        });

        it('should handle unicode characters', () => {
            const plaintext = '你好世界 مرحبا العالم';
            const encrypted = encryption.encrypt(plaintext);
            const decrypted = encryption.decrypt(encrypted);

            expect(decrypted).toBe(plaintext);
        });

        it('should return null for null input', () => {
            const result = encryption.decrypt(null);
            expect(result).toBeNull();
        });

        it('should return null for invalid encrypted data', () => {
            const result = encryption.decrypt({ iv: 'invalid', authTag: 'invalid', data: 'invalid' });
            expect(result).toBeNull();
        });

        it('should return null for missing iv', () => {
            const result = encryption.decrypt({ authTag: 'abc', data: 'abc' });
            expect(result).toBeNull();
        });

        it('should return null for missing data', () => {
            const result = encryption.decrypt({ iv: 'abc', authTag: 'abc' });
            expect(result).toBeNull();
        });
    });

    describe('encryptToString', () => {
        it('should encrypt and return JSON string', () => {
            const plaintext = 'Hello, World!';
            const result = encryption.encryptToString(plaintext);

            expect(typeof result).toBe('string');
            const parsed = JSON.parse(result);
            expect(parsed).toHaveProperty('iv');
            expect(parsed).toHaveProperty('authTag');
            expect(parsed).toHaveProperty('data');
        });

        it('should return null for null input', () => {
            const result = encryption.encryptToString(null);
            expect(result).toBeNull();
        });
    });

    describe('decryptFromString', () => {
        it('should decrypt JSON string back to original plaintext', () => {
            const plaintext = 'Hello, World!';
            const encryptedString = encryption.encryptToString(plaintext);
            const decrypted = encryption.decryptFromString(encryptedString);

            expect(decrypted).toBe(plaintext);
        });

        it('should return null for null input', () => {
            const result = encryption.decryptFromString(null);
            expect(result).toBeNull();
        });

        it('should return null for invalid JSON string', () => {
            const result = encryption.decryptFromString('not valid json');
            expect(result).toBeNull();
        });

        it('should return null for empty string', () => {
            const result = encryption.decryptFromString('');
            expect(result).toBeNull();
        });
    });

    describe('encryption integrity', () => {
        it('should fail decryption with tampered data', () => {
            const plaintext = 'Sensitive data';
            const encrypted = encryption.encrypt(plaintext);

            encrypted.data = 'tampered' + encrypted.data.slice(8);

            const result = encryption.decrypt(encrypted);
            expect(result).toBeNull();
        });

        it('should fail decryption with wrong authTag', () => {
            const plaintext = 'Sensitive data';
            const encrypted = encryption.encrypt(plaintext);

            encrypted.authTag = 'a'.repeat(32);

            const result = encryption.decrypt(encrypted);
            expect(result).toBeNull();
        });
    });
});

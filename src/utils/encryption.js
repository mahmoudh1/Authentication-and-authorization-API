const crypto = require('crypto');
const config = require('../config');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

class EncryptionService {
    constructor() {
        this.key = Buffer.from(config.encryption.key, 'hex');
    }

    encrypt(plaintext) {
        if (!plaintext) return null;

        const iv = crypto.randomBytes(IV_LENGTH);
        const cipher = crypto.createCipheriv(ALGORITHM, this.key, iv);

        let encrypted = cipher.update(plaintext, 'utf8', 'hex');
        encrypted += cipher.final('hex');

        const authTag = cipher.getAuthTag();

        return {
            iv: iv.toString('hex'),
            authTag: authTag.toString('hex'),
            data: encrypted,
        };
    }

    decrypt(encryptedData) {
        if (!encryptedData || !encryptedData.iv || !encryptedData.data) return null;

        try {
            const { iv, authTag, data } = encryptedData;

            const decipher = crypto.createDecipheriv(ALGORITHM, this.key, Buffer.from(iv, 'hex'));

            decipher.setAuthTag(Buffer.from(authTag, 'hex'));

            let decrypted = decipher.update(data, 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return decrypted;
        } catch (error) {
            return null;
        }
    }

    encryptToString(plaintext) {
        const encrypted = this.encrypt(plaintext);
        if (!encrypted) return null;
        return JSON.stringify(encrypted);
    }

    decryptFromString(encryptedString) {
        if (!encryptedString) return null;
        try {
            const encryptedData = JSON.parse(encryptedString);
            return this.decrypt(encryptedData);
        } catch (error) {
            return null;
        }
    }
}

module.exports = new EncryptionService();

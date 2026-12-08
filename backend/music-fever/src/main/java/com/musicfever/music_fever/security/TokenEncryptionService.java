package com.musicfever.music_fever.security;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class TokenEncryptionService {

    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int KEY_LENGTH = 32;
    private static final int IV_LENGTH = 12;
    private static final int TAG_LENGTH = 128;
    private static final String VERSION = "v1:";

    private final SecretKeySpec secretKey;
    private final SecureRandom secureRandom = new SecureRandom();

    public TokenEncryptionService(
            @Value("${spotify.token-encryption-key}") String encodedKey) {

        byte[] key = Base64.getDecoder().decode(encodedKey);

        if (key.length != KEY_LENGTH) {
            throw new IllegalStateException(
                "Invalid token encryption key length"
            );
        }

        this.secretKey = new SecretKeySpec(key, "AES");
        Arrays.fill(key, (byte) 0);
    }

    public String encrypt(String token, long userId) {
        try {
            byte[] iv = new byte[IV_LENGTH];
            secureRandom.nextBytes(iv);

            Cipher cipher = Cipher.getInstance(ALGORITHM);

            cipher.init(
                Cipher.ENCRYPT_MODE,
                secretKey,
                new GCMParameterSpec(TAG_LENGTH, iv)
            );

            cipher.updateAAD(getAAD(userId));

            byte[] encrypted = cipher.doFinal(
                token.getBytes(StandardCharsets.UTF_8)
            );

            byte[] result = ByteBuffer
                .allocate(iv.length + encrypted.length)
                .put(iv)
                .put(encrypted)
                .array();

            return VERSION + Base64.getEncoder()
                .encodeToString(result);

        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Token encryption failed");
        }
    }

    public String decrypt(String encryptedToken, long userId) {
        try {
            if (!encryptedToken.startsWith(VERSION)) {
                throw new IllegalArgumentException();
            }

            byte[] decoded = Base64.getDecoder()
                .decode(encryptedToken.substring(VERSION.length()));

            if (decoded.length < IV_LENGTH + TAG_LENGTH / 8) {
                throw new IllegalArgumentException();
            }

            byte[] iv = Arrays.copyOfRange(decoded, 0, IV_LENGTH);

            byte[] encrypted = Arrays.copyOfRange(
                decoded, IV_LENGTH, decoded.length
            );

            Cipher cipher = Cipher.getInstance(ALGORITHM);

            cipher.init(
                Cipher.DECRYPT_MODE,
                secretKey,
                new GCMParameterSpec(TAG_LENGTH, iv)
            );

            cipher.updateAAD(getAAD(userId));

            return new String(
                cipher.doFinal(encrypted),
                StandardCharsets.UTF_8
            );

        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new IllegalStateException("Token decryption failed");
        }
    }

    private byte[] getAAD(long userId) {
        return ("music-fever:spotify:refresh-token:v1:" + userId)
            .getBytes(StandardCharsets.UTF_8);
    }
}
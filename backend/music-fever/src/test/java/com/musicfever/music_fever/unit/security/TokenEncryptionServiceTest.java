package com.musicfever.music_fever.unit.security;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Base64;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;

import com.musicfever.music_fever.security.TokenEncryptionService;

@ActiveProfiles("unit")
public class TokenEncryptionServiceTest {

    private TokenEncryptionService tokenEncryptionService;

    private static final String TOKEN = "test-refresh-token";
    private static final long USER_ID = 1L;

    @BeforeEach
    void setUp() {
        String key = Base64.getEncoder()
            .encodeToString(new byte[32]);

        this.tokenEncryptionService = new TokenEncryptionService(key);
    }

    @Test
    @DisplayName("Encrypt a token successfully")
    void encrypt_givenValidToken() {
        // Given
        String token = TOKEN;

        // When
        String encryptedToken = tokenEncryptionService.encrypt(token, USER_ID);

        // Then
        assertNotNull(encryptedToken);
        assertNotEquals(token, encryptedToken);
        assertFalse(encryptedToken.contains(token));
    }

    @Test
    @DisplayName("Decrypt an encrypted token successfully")
    void decrypt_givenValidEncryptedToken() {
        // Given
        String encryptedToken = tokenEncryptionService.encrypt(TOKEN, USER_ID);

        // When
        String decryptedToken = tokenEncryptionService.decrypt(
            encryptedToken, USER_ID
        );

        // Then
        assertEquals(TOKEN, decryptedToken);
    }

    @Test
    @DisplayName("Encrypting the same token generates different ciphertexts")
    void encrypt_givenSameTokenTwice() {
        // Given
        String token = TOKEN;

        // When
        String firstEncryptedToken = tokenEncryptionService.encrypt(
            token, USER_ID
        );

        String secondEncryptedToken = tokenEncryptionService.encrypt(
            token, USER_ID
        );

        // Then
        assertNotEquals(firstEncryptedToken, secondEncryptedToken);

        assertEquals(token, tokenEncryptionService.decrypt(
            firstEncryptedToken, USER_ID
        ));

        assertEquals(token, tokenEncryptionService.decrypt(
            secondEncryptedToken, USER_ID
        ));
    }

    @Test
    @DisplayName("Reject decryption using a different user ID")
    void decrypt_givenDifferentUserId() {
        // Given
        String encryptedToken = tokenEncryptionService.encrypt(
            TOKEN, USER_ID
        );

        // When & Then
        assertThrows(RuntimeException.class, () ->
            tokenEncryptionService.decrypt(encryptedToken, 2L)
        );
    }

    @Test
    @DisplayName("Reject decryption using a different encryption key")
    void decrypt_givenDifferentEncryptionKey() {
        // Given
        String encryptedToken = tokenEncryptionService.encrypt(
            TOKEN, USER_ID
        );

        byte[] key = new byte[32];
        key[0] = 1;

        String encodedKey = Base64.getEncoder().encodeToString(key);

        TokenEncryptionService anotherService =
            new TokenEncryptionService(encodedKey);

        // When & Then
        assertThrows(RuntimeException.class, () ->
            anotherService.decrypt(encryptedToken, USER_ID)
        );
    }

    @Test
    @DisplayName("Reject an encryption key with an invalid length")
    void constructor_givenInvalidKeyLength() {
        // Given
        String invalidKey = Base64.getEncoder()
            .encodeToString(new byte[16]);

        // When & Then
        assertThrows(IllegalStateException.class, () ->
            new TokenEncryptionService(invalidKey)
        );
    }
}
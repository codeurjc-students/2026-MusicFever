package com.musicfever.music_fever.unit.security;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Base64;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;

import com.musicfever.music_fever.security.SpotifyOAuthStateService;

@ActiveProfiles("unit")
public class SpotifyOAuthStateServiceTest {

    private SpotifyOAuthStateService spotifyOAuthStateService;

    private static final long USER_ID = 1L;
    private static final long OTHER_USER_ID = 2L;

    @BeforeEach
    void setUp() {
        this.spotifyOAuthStateService = new SpotifyOAuthStateService();
    }

    @Test
    @DisplayName("Generate a valid OAuth state")
    void generateState_givenValidUser() {
        // When
        String state = spotifyOAuthStateService.generateState(USER_ID);

        // Then
        assertNotNull(state);
        assertFalse(state.isBlank());
        assertEquals(32, Base64.getUrlDecoder().decode(state).length);
    }

    @Test
    @DisplayName("Generate different OAuth states for the same user")
    void generateState_givenSameUserTwice() {
        // When
        String firstState = spotifyOAuthStateService.generateState(USER_ID);
        String secondState = spotifyOAuthStateService.generateState(USER_ID);

        // Then
        assertNotEquals(firstState, secondState);
    }

    @Test
    @DisplayName("Validate a correct OAuth state")
    void validateState_givenValidState() {
        // Given
        String state = spotifyOAuthStateService.generateState(USER_ID);

        // When
        boolean result = spotifyOAuthStateService.validateState(USER_ID, state);

        // Then
        assertTrue(result);
    }

    @Test
    @DisplayName("Reject an incorrect OAuth state")
    void validateState_givenInvalidState() {
        // Given
        String state = spotifyOAuthStateService.generateState(USER_ID);

        // When
        boolean result = spotifyOAuthStateService.validateState(USER_ID, "invalid-state");

        // Then
        assertFalse(result);
        assertTrue(spotifyOAuthStateService.validateState(USER_ID, state));
    }

    @Test
    @DisplayName("Reject a null OAuth state")
    void validateState_givenNullState() {
        // Given
        spotifyOAuthStateService.generateState(USER_ID);

        // When
        boolean result = spotifyOAuthStateService.validateState(USER_ID, null);

        // Then
        assertFalse(result);
    }

    @Test
    @DisplayName("Reject a blank OAuth state")
    void validateState_givenBlankState() {
        // Given
        spotifyOAuthStateService.generateState(USER_ID);

        // When
        boolean result = spotifyOAuthStateService.validateState(USER_ID, " ");

        // Then
        assertFalse(result);
    }

    @Test
    @DisplayName("Reject an OAuth state belonging to another user")
    void validateState_givenDifferentUser() {
        // Given
        String state = spotifyOAuthStateService.generateState(USER_ID);
        String otherState = spotifyOAuthStateService.generateState(OTHER_USER_ID);

        // When
        boolean result = spotifyOAuthStateService.validateState(OTHER_USER_ID, state);

        // Then
        assertFalse(result);
        assertTrue(spotifyOAuthStateService.validateState(USER_ID, state));
        assertTrue(spotifyOAuthStateService.validateState(OTHER_USER_ID, otherState));
    }

    @Test
    @DisplayName("Reject an OAuth state that has already been used")
    void validateState_givenUsedState() {
        // Given
        String state = spotifyOAuthStateService.generateState(USER_ID);
        assertTrue(spotifyOAuthStateService.validateState(USER_ID, state));

        // When
        boolean result = spotifyOAuthStateService.validateState(USER_ID, state);

        // Then
        assertFalse(result);
    }

    @Test
    @DisplayName("Reject an OAuth state when no authorization is pending")
    void validateState_givenNoPendingAuthorization() {
        // When
        boolean result = spotifyOAuthStateService.validateState(USER_ID, "unknown-state");

        // Then
        assertFalse(result);
    }

    @Test
    @DisplayName("Reject a previous OAuth state after generating a new one")
    void validateState_givenReplacedState() {
        // Given
        String firstState = spotifyOAuthStateService.generateState(USER_ID);
        String secondState = spotifyOAuthStateService.generateState(USER_ID);

        // When
        boolean result = spotifyOAuthStateService.validateState(USER_ID, firstState);

        // Then
        assertFalse(result);
        assertTrue(spotifyOAuthStateService.validateState(USER_ID, secondState));
    }

    @Test
    @DisplayName("Invalidate a pending OAuth state")
    void invalidateState_givenPendingAuthorization() {
        // Given
        String state = spotifyOAuthStateService.generateState(USER_ID);

        // When
        spotifyOAuthStateService.invalidateState(USER_ID);

        // Then
        assertFalse(spotifyOAuthStateService.validateState(USER_ID, state));
    }

    @Test
    @DisplayName("Invalidate an OAuth state without affecting other users")
    void invalidateState_givenMultipleUsers() {
        // Given
        String state = spotifyOAuthStateService.generateState(USER_ID);
        String otherState = spotifyOAuthStateService.generateState(OTHER_USER_ID);

        // When
        spotifyOAuthStateService.invalidateState(USER_ID);

        // Then
        assertFalse(spotifyOAuthStateService.validateState(USER_ID, state));
        assertTrue(spotifyOAuthStateService.validateState(OTHER_USER_ID, otherState));
    }

    @Test
    @DisplayName("Invalidate an OAuth state when no authorization is pending")
    void invalidateState_givenNoPendingAuthorization() {
        // When & Then
        assertDoesNotThrow(() -> spotifyOAuthStateService.invalidateState(USER_ID));
    }
}
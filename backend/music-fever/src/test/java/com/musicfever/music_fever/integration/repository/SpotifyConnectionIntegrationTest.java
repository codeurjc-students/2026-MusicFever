package com.musicfever.music_fever.integration.repository;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;
import org.springframework.transaction.annotation.Transactional;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.model.SpotifyConnection;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.SpotifyConnectionRepository;
import com.musicfever.music_fever.repository.UserRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ActiveProfiles("test")
@SpringBootTest(properties = {
    "spotify.token-encryption-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    "spotify.client-id=test-client-id",
    "spotify.client-secret=test-client-secret",
    "spotify.redirect-uri=https://127.0.0.1:8443/api/v1/spotify/callback"
})
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
@Transactional
public class SpotifyConnectionIntegrationTest extends PostgresTestBase {

    // Repositories
    private final SpotifyConnectionRepository repository;
    private final UserRepository userRepository;

    @PersistenceContext
    private EntityManager entityManager;

    // Test Objects
    private static final String SPOTIFY_ACCOUNT_ID = "test-spotify-account";
    private static final String ENCRYPTED_REFRESH_TOKEN = "encrypted-refresh-token";

    UserEntity connectedUser;
    UserEntity disconnectedUser;
    SpotifyConnection connectionTest;

    public SpotifyConnectionIntegrationTest(SpotifyConnectionRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    @BeforeEach
    void setup() {
        userRepository.deleteAll();
        userRepository.flush();

        repository.deleteAll();
        repository.flush();
        
        // Given
        String suffix = UUID.randomUUID().toString().substring(0, 8);

        connectedUser = new UserEntity("Connected" + suffix, "password", "connected" + suffix + "@gmail.com");
        disconnectedUser = new UserEntity("Disconnected" + suffix, "password", "disconnected" + suffix + "@gmail.com");

        connectedUser = userRepository.saveAndFlush(connectedUser);
        disconnectedUser = userRepository.saveAndFlush(disconnectedUser);

        connectionTest = new SpotifyConnection(connectedUser, SPOTIFY_ACCOUNT_ID, ENCRYPTED_REFRESH_TOKEN);
        connectionTest = repository.saveAndFlush(connectionTest);

        entityManager.clear();
    }

    @Test
    @DisplayName("Find a Spotify connection by its user ID")
    void findByUserId_givenConnectedUser() {
        // When
        Optional<SpotifyConnection> result = repository.findByUser_Id(connectedUser.getId());

        // Then
        assertTrue(result.isPresent());
        assertEquals(connectionTest.getId(), result.get().getId());
        assertEquals(connectedUser.getId(), result.get().getUser().getId());
        assertEquals(SPOTIFY_ACCOUNT_ID, result.get().getSpotifyAccountId());
        assertEquals(ENCRYPTED_REFRESH_TOKEN, result.get().getEncryptedRefreshToken());
        assertNotNull(result.get().getConnectedAt());
    }

    @Test
    @DisplayName("Return empty when the user has no Spotify connection")
    void findByUserId_givenDisconnectedUser() {
        // When
        Optional<SpotifyConnection> result = repository.findByUser_Id(disconnectedUser.getId());

        // Then
        assertTrue(result.isEmpty());
    }

    @Test
    @DisplayName("Check whether a user has a Spotify connection")
    void existsByUserIdTest() {
        // When
        boolean connected = repository.existsByUser_Id(connectedUser.getId());
        boolean disconnected = repository.existsByUser_Id(disconnectedUser.getId());

        // Then
        assertTrue(connected);
        assertFalse(disconnected);
    }

    @Test
    @DisplayName("Delete a Spotify connection without deleting its user")
    void deleteByUserId_givenConnectedUser() {
        // When
        repository.deleteByUser_Id(connectedUser.getId());
        repository.flush();
        entityManager.clear();

        // Then
        assertFalse(repository.existsByUser_Id(connectedUser.getId()));
        assertTrue(repository.findById(connectionTest.getId()).isEmpty());
        assertTrue(userRepository.existsById(connectedUser.getId()));
    }

    @Test
    @DisplayName("Allow deleting a non-existing Spotify connection")
    void deleteByUserId_givenDisconnectedUser() {
        // When
        repository.deleteByUser_Id(disconnectedUser.getId());
        repository.flush();
        entityManager.clear();

        // Then
        assertFalse(repository.existsByUser_Id(disconnectedUser.getId()));
        assertTrue(userRepository.existsById(disconnectedUser.getId()));
        assertTrue(repository.existsByUser_Id(connectedUser.getId()));
    }

    @Test
    @DisplayName("Reject multiple Spotify connections belonging to the same user")
    void save_givenUserAlreadyConnected() {
        // Given
        SpotifyConnection duplicate = new SpotifyConnection(connectedUser, "another-account", "another-encrypted-token");

        // When / Then
        assertThrows(DataIntegrityViolationException.class, () -> repository.saveAndFlush(duplicate));
    }

    @Test
    @DisplayName("Allow different users to have independent Spotify connections")
    void save_givenDifferentUsers() {
        // Given
        SpotifyConnection secondConnection = new SpotifyConnection(disconnectedUser, "second-account", "second-encrypted-token");

        // When
        repository.saveAndFlush(secondConnection);
        entityManager.clear();

        // Then
        SpotifyConnection first = repository.findByUser_Id(connectedUser.getId()).orElseThrow();
        SpotifyConnection second = repository.findByUser_Id(disconnectedUser.getId()).orElseThrow();

        assertNotEquals(first.getId(), second.getId());
        assertEquals(SPOTIFY_ACCOUNT_ID, first.getSpotifyAccountId());
        assertEquals("second-account", second.getSpotifyAccountId());
        assertEquals(ENCRYPTED_REFRESH_TOKEN, first.getEncryptedRefreshToken());
        assertEquals("second-encrypted-token", second.getEncryptedRefreshToken());
    }

    @Test
    @DisplayName("Persist a Spotify connection with an invalidated refresh token")
    void save_givenInvalidatedAuthorization() {
        // Given
        SpotifyConnection connection = repository.findByUser_Id(connectedUser.getId()).orElseThrow();

        connection.invalidateAuthorization();

        // When
        repository.saveAndFlush(connection);
        entityManager.clear();

        // Then
        SpotifyConnection result = repository.findByUser_Id(connectedUser.getId()).orElseThrow();

        assertNull(result.getEncryptedRefreshToken());
        assertTrue(result.requiresReconnection());
        assertEquals(SPOTIFY_ACCOUNT_ID, result.getSpotifyAccountId());
        assertTrue(repository.existsByUser_Id(connectedUser.getId()));
    }
}
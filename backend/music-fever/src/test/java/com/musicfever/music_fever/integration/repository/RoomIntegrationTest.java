package com.musicfever.music_fever.integration.repository;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;
import org.springframework.transaction.annotation.Transactional;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.enums.RoomState;
import com.musicfever.music_fever.enums.RoomUserRole;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.Room;
import com.musicfever.music_fever.model.RoomUser;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.PlaylistRepository;
import com.musicfever.music_fever.repository.RoomRepository;
import com.musicfever.music_fever.repository.UserRepository;

@ActiveProfiles("test")
@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
@Transactional
public class RoomIntegrationTest extends PostgresTestBase {

    // Repositories and tools
    private final RoomRepository repository;
    private final UserRepository userRepository;
    private final PlaylistRepository playlistRepository;
    private final EntityManager entityManager;

    // Test Objects
    UserEntity hostTest;
    UserEntity aliceTest;
    Playlist playlistTest;

    Room activeRoomTest;
    Room secondRoomTest;
    Room closedRoomTest;

    public RoomIntegrationTest(
            RoomRepository repository,
            UserRepository userRepository,
            PlaylistRepository playlistRepository,
            EntityManager entityManager) {

        this.repository = repository;
        this.userRepository = userRepository;
        this.playlistRepository = playlistRepository;
        this.entityManager = entityManager;
    }

    @BeforeEach
    void setup() {
        userRepository.deleteAll();
        userRepository.flush();

        playlistRepository.deleteAll();
        playlistRepository.flush();

        repository.deleteAll();
        repository.flush();

        // Given
        hostTest = new UserEntity(
            "TestHost", "password", "host@test.com"
        );

        aliceTest = new UserEntity(
            "Alice", "password", "alice@test.com"
        );

        hostTest = userRepository.save(hostTest);
        aliceTest = userRepository.save(aliceTest);

        playlistTest = new Playlist();
        playlistTest.setName("Test Playlist");
        playlistTest.setDescription("Default playlist");
        playlistTest.setCreationDate(LocalDate.now());
        playlistTest.setUser(hostTest);
        playlistTest.setTracks(new ArrayList<>());

        playlistTest = playlistRepository.save(playlistTest);

        // First room: active, with connected participants
        activeRoomTest = createRoom(
            "ABC123",
            RoomState.ACTIVE,
            LocalDateTime.of(2026, 1, 10, 10, 0)
        );

        addRegisteredParticipant(
            activeRoomTest, aliceTest, true
        );

        addGuestParticipant(
            activeRoomTest, "_Charlie", "token-active", true
        );

        // Second room: active, with disconnected participants
        secondRoomTest = createRoom(
            "DEF456",
            RoomState.ACTIVE,
            LocalDateTime.of(2026, 1, 20, 10, 0)
        );

        addRegisteredParticipant(
            secondRoomTest, aliceTest, false
        );

        addGuestParticipant(
            secondRoomTest, "_Bob", "token-disconnected", false
        );

        // Third room: closed
        closedRoomTest = createRoom(
            "GHI789",
            RoomState.CLOSED,
            LocalDateTime.of(2026, 1, 30, 10, 0)
        );

        closedRoomTest.setClosedAt(
            LocalDateTime.of(2026, 1, 31, 10, 0)
        );

        addGuestParticipant(
            closedRoomTest, "_David", "token-closed", true
        );

        activeRoomTest = repository.save(activeRoomTest);
        secondRoomTest = repository.save(secondRoomTest);
        closedRoomTest = repository.save(closedRoomTest);

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    @DisplayName("Check whether a room code exists ignoring case")
    void existsByCodeIgnoringCaseTest() {
        // When
        boolean uppercase =
            repository.existsByCodeIgnoringCase("ABC123");

        boolean lowercase =
            repository.existsByCodeIgnoringCase("abc123");

        boolean missing =
            repository.existsByCodeIgnoringCase("ZZZ999");

        // Then
        assertTrue(uppercase);
        assertTrue(lowercase);
        assertFalse(missing);
    }

    @Test
    @DisplayName("Find rooms by code and state ignoring case")
    void findByCodeIgnoringCaseAndStateTest() {
        // When
        Optional<Room> active =
            repository.findByCodeIgnoringCaseAndState(
                "abc123", RoomState.ACTIVE
            );

        Optional<Room> closed =
            repository.findByCodeIgnoringCaseAndState(
                "ghi789", RoomState.CLOSED
            );

        Optional<Room> wrongState =
            repository.findByCodeIgnoringCaseAndState(
                "ABC123", RoomState.CLOSED
            );

        Optional<Room> missing =
            repository.findByCodeIgnoringCaseAndState(
                "ZZZ999", RoomState.ACTIVE
            );

        // Then
        assertTrue(active.isPresent());
        assertEquals(activeRoomTest.getId(), active.get().getId());

        assertTrue(closed.isPresent());
        assertEquals(closedRoomTest.getId(), closed.get().getId());

        assertTrue(wrongState.isEmpty());
        assertTrue(missing.isEmpty());
    }

    @Test
    @DisplayName("Check whether a connected participant belongs to a room ignoring case")
    void existsByIdAndParticipantsUsernameIgnoreCaseAndConnectedTest() {
        // When
        boolean connected = repository
            .existsByIdAndParticipants_UsernameIgnoreCaseAndParticipants_ConnectedIsTrue(
                activeRoomTest.getId(), "aLiCe"
            );

        boolean disconnected = repository
            .existsByIdAndParticipants_UsernameIgnoreCaseAndParticipants_ConnectedIsTrue(
                secondRoomTest.getId(), "ALICE"
            );

        boolean missing = repository
            .existsByIdAndParticipants_UsernameIgnoreCaseAndParticipants_ConnectedIsTrue(
                activeRoomTest.getId(), "Unknown"
            );

        // Then
        assertTrue(connected);
        assertFalse(disconnected);
        assertFalse(missing);
    }

    @Test
    @DisplayName("Check whether a guest token belongs to a connected participant in an open room")
    void existsByGuestTokenAndConnectedAndClosedAtIsNullTest() {
        // When
        boolean active = repository
            .existsByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndClosedAtIsNull(
                "token-active"
            );

        boolean disconnected = repository
            .existsByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndClosedAtIsNull(
                "token-disconnected"
            );

        boolean closed = repository
            .existsByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndClosedAtIsNull(
                "token-closed"
            );

        boolean missing = repository
            .existsByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndClosedAtIsNull(
                "unknown-token"
            );

        // Then
        assertTrue(active);
        assertFalse(disconnected);
        assertFalse(closed);
        assertFalse(missing);
    }

    @Test
    @DisplayName("Find a room by guest token when the room is not closed")
    void findByParticipantsGuestTokenAndClosedAtIsNullTest() {
        // When
        Optional<Room> active =
            repository.findByParticipants_GuestTokenAndClosedAtIsNull(
                "token-active"
            );

        Optional<Room> disconnected =
            repository.findByParticipants_GuestTokenAndClosedAtIsNull(
                "token-disconnected"
            );

        Optional<Room> closed =
            repository.findByParticipants_GuestTokenAndClosedAtIsNull(
                "token-closed"
            );

        // Then
        assertTrue(active.isPresent());
        assertEquals(activeRoomTest.getId(), active.get().getId());

        assertTrue(disconnected.isPresent());
        assertEquals(secondRoomTest.getId(), disconnected.get().getId());

        assertTrue(closed.isEmpty());
    }

    @Test
    @DisplayName("Find rooms by guest token and room state")
    void findByParticipantsGuestTokenAndStateTest() {
        // When
        Optional<Room> active =
            repository.findByParticipants_GuestTokenAndState(
                "token-active", RoomState.ACTIVE
            );

        Optional<Room> closed =
            repository.findByParticipants_GuestTokenAndState(
                "token-closed", RoomState.CLOSED
            );

        Optional<Room> wrongState =
            repository.findByParticipants_GuestTokenAndState(
                "token-closed", RoomState.ACTIVE
            );

        // Then
        assertTrue(active.isPresent());
        assertEquals(activeRoomTest.getId(), active.get().getId());

        assertTrue(closed.isPresent());
        assertEquals(closedRoomTest.getId(), closed.get().getId());

        assertTrue(wrongState.isEmpty());
    }

    @Test
    @DisplayName("Check whether a room contains a participant with a given username")
    void existsByCodeAndParticipantsUsernameTest() {
        // When
        boolean registered = repository
            .existsByCodeAndParticipants_Username(
                "ABC123", "Alice"
            );

        boolean guest = repository
            .existsByCodeAndParticipants_Username(
                "ABC123", "_Charlie"
            );

        boolean wrongRoom = repository
            .existsByCodeAndParticipants_Username(
                "GHI789", "Alice"
            );

        boolean missing = repository
            .existsByCodeAndParticipants_Username(
                "ABC123", "Unknown"
            );

        // Then
        assertTrue(registered);
        assertTrue(guest);
        assertFalse(wrongRoom);
        assertFalse(missing);
    }

    @Test
    @DisplayName("Check whether a room contains a participant with a given guest token")
    void existsByCodeAndParticipantsGuestTokenTest() {
        // When
        boolean active = repository
            .existsByCodeAndParticipants_GuestToken(
                "ABC123", "token-active"
            );

        boolean disconnected = repository
            .existsByCodeAndParticipants_GuestToken(
                "DEF456", "token-disconnected"
            );

        boolean wrongRoom = repository
            .existsByCodeAndParticipants_GuestToken(
                "ABC123", "token-closed"
            );

        boolean missing = repository
            .existsByCodeAndParticipants_GuestToken(
                "ABC123", "unknown-token"
            );

        // Then
        assertTrue(active);
        assertTrue(disconnected);
        assertFalse(wrongRoom);
        assertFalse(missing);
    }

    @Test
    @DisplayName("Find active rooms by connected guest token")
    void findByGuestTokenAndConnectedAndStateTest() {
        // When
        Optional<Room> active = repository
            .findByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndState(
                "token-active", RoomState.ACTIVE
            );

        Optional<Room> disconnected = repository
            .findByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndState(
                "token-disconnected", RoomState.ACTIVE
            );

        Optional<Room> wrongState = repository
            .findByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndState(
                "token-closed", RoomState.ACTIVE
            );

        Optional<Room> closed = repository
            .findByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndState(
                "token-closed", RoomState.CLOSED
            );

        // Then
        assertTrue(active.isPresent());
        assertEquals(activeRoomTest.getId(), active.get().getId());

        assertTrue(disconnected.isEmpty());
        assertTrue(wrongState.isEmpty());

        assertTrue(closed.isPresent());
        assertEquals(closedRoomTest.getId(), closed.get().getId());
    }

    @Test
    @DisplayName("Find user rooms ordered by creation date")
    void findByParticipantsUsernameOrderByCreatedAtTest() {
        // When
        List<Room> results =
            repository.findByParticipants_UsernameOrderByCreatedAt(
                "Alice"
            );

        List<Room> missing =
            repository.findByParticipants_UsernameOrderByCreatedAt(
                "Unknown"
            );

        // Then
        assertEquals(2, results.size());

        assertEquals(
            activeRoomTest.getId(),
            results.get(0).getId()
        );

        assertEquals(
            secondRoomTest.getId(),
            results.get(1).getId()
        );

        assertTrue(
            results.get(0).getCreatedAt().isBefore(
                results.get(1).getCreatedAt()
            )
        );

        assertTrue(missing.isEmpty());
    }

    private Room createRoom(
            String code,
            RoomState state,
            LocalDateTime createdAt) {

        Room room = new Room(hostTest, playlistTest);
        room.setCode(code);
        room.setState(state);
        room.setCreatedAt(createdAt);

        RoomUser host = new RoomUser(hostTest);
        host.setRole(RoomUserRole.HOST);
        host.setRoom(room);

        room.getParticipants().add(host);

        return room;
    }

    private void addRegisteredParticipant(
            Room room,
            UserEntity user,
            boolean connected) {

        RoomUser participant = new RoomUser(user);
        participant.setRole(RoomUserRole.PARTICIPANT);
        participant.setRoom(room);
        participant.setConnected(connected);

        if (!connected) {
            participant.setLeftAt(
                LocalDateTime.of(2026, 1, 15, 10, 0)
            );
        }

        room.getParticipants().add(participant);
    }

    private void addGuestParticipant(
            Room room,
            String username,
            String token,
            boolean connected) {

        RoomUser guest = new RoomUser();
        guest.setUsername(username);
        guest.setGuestToken(token);
        guest.setRole(RoomUserRole.PARTICIPANT);
        guest.setRoom(room);
        guest.setConnected(connected);

        if (!connected) {
            guest.setLeftAt(
                LocalDateTime.of(2026, 1, 25, 10, 0)
            );
        }

        room.getParticipants().add(guest);
    }

    @Test
    @DisplayName("Count rooms by their state")
    void countByStateTest() {
        // When
        int activeRooms = repository.countByState(RoomState.ACTIVE);
        int closedRooms = repository.countByState(RoomState.CLOSED);

        // Then
        assertEquals(2, activeRooms);
        assertEquals(1, closedRooms);
    }
}
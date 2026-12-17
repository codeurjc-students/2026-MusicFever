package com.musicfever.music_fever.unit.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mapstruct.factory.Mappers;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.server.ResponseStatusException;

import com.musicfever.music_fever.dto.room.RoomDTO;
import com.musicfever.music_fever.dto.room.RoomTrackDTO;
import com.musicfever.music_fever.dto.room.RoomUserDTO;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.enums.RoomState;
import com.musicfever.music_fever.enums.RoomUserRole;
import com.musicfever.music_fever.exception.RoomNotFoundException;
import com.musicfever.music_fever.exception.UserAlreadyExistsException;
import com.musicfever.music_fever.exception.UserAlreadyInRoomException;
import com.musicfever.music_fever.exception.UserNotInRoomException;
import com.musicfever.music_fever.mapper.model.PlaylistMapper;
import com.musicfever.music_fever.mapper.model.PlaylistMapperImpl;
import com.musicfever.music_fever.mapper.model.RoomMapper;
import com.musicfever.music_fever.mapper.model.RoomMapperImpl;
import com.musicfever.music_fever.mapper.model.TrackMapper;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.Room;
import com.musicfever.music_fever.model.RoomTrack;
import com.musicfever.music_fever.model.RoomUser;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.RoomRepository;
import com.musicfever.music_fever.service.PlaylistService;
import com.musicfever.music_fever.service.RoomService;
import com.musicfever.music_fever.service.TrackService;
import com.musicfever.music_fever.service.UserService;

public class RoomServiceTest {

    // Mocks and tools
    RoomService service;
    RoomRepository repository;
    RoomMapper mapper;
    TrackMapper trackMapper;
    UserService userService;
    PlaylistService playlistService;
    TrackService trackService;

    // Test Objects
    private static final int TEST_OBJECTS = 3;

    UserEntity hostTest;
    UserEntity participantTest;
    RoomUser hostRoomUser;
    RoomUser participantRoomUser;

    Room roomTest;
    Playlist playlistTest;
    Track[] tracksTest;

    @BeforeEach
    void setup() {
        // Given
        repository = mock(RoomRepository.class);
        userService = mock(UserService.class);
        playlistService = mock(PlaylistService.class);
        trackService = mock(TrackService.class);

        trackMapper = Mappers.getMapper(TrackMapper.class);
        PlaylistMapper playlistMapper = new PlaylistMapperImpl(trackMapper);
        mapper = new RoomMapperImpl(playlistMapper);

        service = new RoomService(
            repository,
            mapper,
            userService,
            playlistService,
            trackService
        );

        tracksTest = new Track[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++) {
            tracksTest[i] = new Track();
            tracksTest[i].setId((long) i);
            tracksTest[i].setName("Test Track " + i);
        }

        playlistTest = new Playlist();
        playlistTest.setId(1L);
        playlistTest.setName("Test Playlist");
        playlistTest.setDescription("Test Description");
        playlistTest.setTracks(new ArrayList<>(List.of(tracksTest)));

        hostTest = new UserEntity(
            "Host", "password", "host@gmail.com"
        );

        participantTest = new UserEntity(
            "Alice", "password", "alice@gmail.com"
        );

        roomTest = new Room(hostTest, playlistTest);
        roomTest.setId(1L);
        roomTest.setCode("ABC123");

        hostRoomUser = new RoomUser(hostTest);
        hostRoomUser.setRole(RoomUserRole.HOST);
        hostRoomUser.setRoom(roomTest);
        hostRoomUser.setConnected(true);

        participantRoomUser = new RoomUser(participantTest);
        participantRoomUser.setRole(RoomUserRole.PARTICIPANT);
        participantRoomUser.setRoom(roomTest);
        participantRoomUser.setConnected(true);

        roomTest.getParticipants().add(hostRoomUser);
        roomTest.getParticipants().add(participantRoomUser);

        when(repository.findById(1L))
            .thenReturn(Optional.of(roomTest));

        when(repository.findByCodeIgnoringCaseAndState(
            "ABC123", RoomState.ACTIVE
        )).thenReturn(Optional.of(roomTest));
    }

    @Test
    @DisplayName("Create a room with a unique code and assign its host")
    void createRoomTest() {
        // Given
        when(userService.getActiveUserByUsername("Host"))
            .thenReturn(hostTest);

        when(playlistService.getPlaylistIfAuthorized(1L, "Host"))
            .thenReturn(playlistTest);

        when(repository.save(any(Room.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        // When
        RoomDTO result = service.createRoom("Host", 1L);

        // Then
        assertNotNull(result);
        assertEquals(RoomUserRole.HOST, result.role());
        assertEquals("Host", result.hostName());
        assertEquals(0, result.numberOfParticipants());
        assertEquals(playlistTest.getId(), result.defaultPlaylist().id());

        assertNotNull(result.code());
        assertTrue(result.code().matches("[A-Z0-9]{6}"));

        Room created = hostTest.getActiveRoom();

        assertNotNull(created);
        assertSame(hostTest, created.getHost());
        assertSame(playlistTest, created.getDefaultPlaylist());
        assertEquals(RoomState.ACTIVE, created.getState());
        assertEquals(result.code(), created.getCode());

        assertEquals(1, created.getParticipants().size());

        RoomUser roomHost = created.getParticipants().getFirst();

        assertEquals(RoomUserRole.HOST, roomHost.getRole());
        assertEquals("Host", roomHost.getUsername());
        assertTrue(roomHost.isConnected());
        assertSame(created, roomHost.getRoom());

        verify(repository).existsByCodeIgnoringCase(created.getCode());
        verify(repository).save(created);
    }

    @Test
    @DisplayName("Reject room creation when the user is already in a room")
    void createRoom_givenUserAlreadyInRoom() {
        // Given
        hostTest.setActiveRoom(roomTest);

        when(userService.getActiveUserByUsername("Host"))
            .thenReturn(hostTest);

        // When / Then
        assertThrows(
            UserAlreadyInRoomException.class,
            () -> service.createRoom("Host", 1L)
        );

        verifyNoInteractions(playlistService);
        verify(repository, never()).save(any(Room.class));
    }

    @Test
    @DisplayName("Join an active room as a registered participant")
    void joinRoomAsRegisteredTest() {
        // Given
        roomTest.getParticipants().remove(participantRoomUser);

        when(userService.getActiveUserByUsername("Alice"))
            .thenReturn(participantTest);

        // When
        service.joinRoomAsRegistered("ABC123", "Alice");

        // Then
        assertSame(roomTest, participantTest.getActiveRoom());
        assertEquals(2, roomTest.getParticipants().size());

        RoomUser joined = roomTest.getParticipants().getLast();

        assertEquals("Alice", joined.getUsername());
        assertEquals(RoomUserRole.PARTICIPANT, joined.getRole());
        assertTrue(joined.isConnected());
        assertSame(roomTest, joined.getRoom());
    }

    @Test
    @DisplayName("Reconnect an existing registered participant")
    void joinRoomAsRegistered_givenDisconnectedUser() {
        // Given
        participantRoomUser.setConnected(false);
        participantRoomUser.setLeftAt(LocalDateTime.now());

        when(userService.getActiveUserByUsername("Alice"))
            .thenReturn(participantTest);

        // When
        service.joinRoomAsRegistered("ABC123", "Alice");

        // Then
        assertTrue(participantRoomUser.isConnected());
        assertNull(participantRoomUser.getLeftAt());
        assertSame(roomTest, participantTest.getActiveRoom());
        assertEquals(2, roomTest.getParticipants().size());
    }

    @Test
    @DisplayName("Reject registered users already belonging to an active room")
    void joinRoomAsRegistered_givenUserAlreadyInRoom() {
        // Given
        participantTest.setActiveRoom(roomTest);

        when(userService.getActiveUserByUsername("Alice"))
            .thenReturn(participantTest);

        // When / Then
        assertThrows(
            UserAlreadyInRoomException.class,
            () -> service.joinRoomAsRegistered("ABC123", "Alice")
        );
    }

    @Test
    @DisplayName("Join an active room as a new guest")
    void joinRoomAsGuestTest() {
        // When
        String token = service.joinRoomAsGuest(
            "ABC123", "Charlie", null
        );

        // Then
        assertNotNull(token);
        assertFalse(token.isBlank());
        assertEquals(3, roomTest.getParticipants().size());

        RoomUser guest = roomTest.getParticipants().getLast();

        assertEquals("_Charlie", guest.getUsername());
        assertEquals(token, guest.getGuestToken());
        assertEquals(RoomUserRole.PARTICIPANT, guest.getRole());
        assertTrue(guest.isConnected());
        assertSame(roomTest, guest.getRoom());
    }

    @Test
    @DisplayName("Reconnect a guest and generate a new guest token")
    void joinRoomAsGuest_givenDisconnectedGuest() {
        // Given
        RoomUser guest = new RoomUser();
        guest.setUsername("_Charlie");
        guest.setGuestToken("old-token");
        guest.setConnected(false);
        guest.setLeftAt(LocalDateTime.now());
        guest.setRoom(roomTest);

        roomTest.getParticipants().add(guest);

        // When
        String token = service.joinRoomAsGuest(
            "ABC123", null, "old-token"
        );

        // Then
        assertNotNull(token);
        assertNotEquals("old-token", token);
        assertEquals(token, guest.getGuestToken());
        assertTrue(guest.isConnected());
        assertNull(guest.getLeftAt());
        assertEquals(3, roomTest.getParticipants().size());
    }

    @Test
    @DisplayName("Reject guest usernames already connected to the room")
    void joinRoomAsGuest_givenDuplicateUsername() {
        // Given
        when(repository
            .existsByIdAndParticipants_UsernameIgnoreCaseAndParticipants_ConnectedIsTrue(
                1L, "_Charlie"
            )).thenReturn(true);

        // When / Then
        assertThrows(
            UserAlreadyExistsException.class,
            () -> service.joinRoomAsGuest("ABC123", "Charlie", null)
        );

        assertEquals(2, roomTest.getParticipants().size());
    }

    @Test
    @DisplayName("Reject a guest token already connected to a room")
    void joinRoomAsGuest_givenActiveGuestToken() {
        // Given
        when(repository
            .existsByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndClosedAtIsNull(
                "active-token"
            )).thenReturn(true);

        // When / Then
        assertThrows(
            UserAlreadyInRoomException.class,
            () -> service.joinRoomAsGuest(
                "ABC123", null, "active-token"
            )
        );
    }

    @Test
    @DisplayName("Get the active room code for a registered user")
    void getActiveRoom_givenRegisteredUser() {
        // Given
        hostTest.setActiveRoom(roomTest);

        when(userService.getActiveUserByUsername("Host"))
            .thenReturn(hostTest);

        // When
        Optional<String> result =
            service.getActiveRoom("Host", null);

        // Then
        assertEquals(Optional.of("ABC123"), result);
    }

    @Test
    @DisplayName("Get the active room code using a guest token")
    void getActiveRoom_givenGuestToken() {
        // Given
        when(repository
            .findByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndState(
                "guest-token", RoomState.ACTIVE
            )).thenReturn(Optional.of(roomTest));

        // When
        Optional<String> result =
            service.getActiveRoom(null, "guest-token");

        // Then
        assertEquals(Optional.of("ABC123"), result);
    }

    @Test
    @DisplayName("Return empty when the user has no active room")
    void getActiveRoom_givenNoActiveRoom() {
        // Given
        when(userService.getActiveUserByUsername("Host"))
            .thenReturn(hostTest);

        // When
        Optional<String> result =
            service.getActiveRoom("Host", null);

        Optional<String> anonymousResult =
            service.getActiveRoom(null, null);

        // Then
        assertTrue(result.isEmpty());
        assertTrue(anonymousResult.isEmpty());
    }

    @Test
    @DisplayName("Get room information with the participant's role and connected users")
    void getRoomForUserTest() {
        // When
        RoomDTO result = service.getRoomForUser(
            "Alice", null, "ABC123"
        );

        // Then
        assertNotNull(result);
        assertEquals(1L, result.id());
        assertEquals("ABC123", result.code());
        assertEquals("Host", result.hostName());
        assertEquals(RoomUserRole.PARTICIPANT, result.role());
        assertEquals(1, result.numberOfParticipants());
        assertEquals(playlistTest.getId(), result.defaultPlaylist().id());
    }

    @Test
    @DisplayName("Identify the host when retrieving room information")
    void getRoomForUser_givenHost() {
        // When
        RoomDTO result = service.getRoomForUser(
            "Host", null, "ABC123"
        );

        // Then
        assertNotNull(result);
        assertEquals(RoomUserRole.HOST, result.role());
        assertEquals("Host", result.hostName());
        assertEquals(1, result.numberOfParticipants());
    }

    @Test
    @DisplayName("Reject disconnected users when retrieving room information")
    void getRoomForUser_givenDisconnectedUser() {
        // Given
        participantRoomUser.setConnected(false);

        // When / Then
        assertThrows(
            UserNotInRoomException.class,
            () -> service.getRoomForUser(
                "Alice", null, "ABC123"
            )
        );
    }

    @Test
    @DisplayName("Allow participants to leave an active room")
    void leaveRoomTest() {
        // Given
        participantTest.setActiveRoom(roomTest);

        // When
        service.leaveRoom("Alice", null, "ABC123");

        // Then
        assertFalse(participantRoomUser.isConnected());
        assertNotNull(participantRoomUser.getLeftAt());
        assertNull(participantTest.getActiveRoom());
        assertEquals(RoomState.ACTIVE, roomTest.getState());
    }

    @Test
    @DisplayName("Prevent the host from leaving without closing the room")
    void leaveRoom_givenHost() {
        // When / Then
        assertThrows(
            ResponseStatusException.class,
            () -> service.leaveRoom("Host", null, "ABC123")
        );

        assertTrue(hostRoomUser.isConnected());
    }

    @Test
    @DisplayName("Close a room and disconnect all participants")
    void closeRoomTest() {
        // Given
        hostTest.setActiveRoom(roomTest);
        participantTest.setActiveRoom(roomTest);

        // When
        service.closeRoom("Host", null, "ABC123");

        // Then
        assertEquals(RoomState.CLOSED, roomTest.getState());
        assertNotNull(roomTest.getClosedAt());

        assertFalse(hostRoomUser.isConnected());
        assertFalse(participantRoomUser.isConnected());

        assertNotNull(hostRoomUser.getLeftAt());
        assertNotNull(participantRoomUser.getLeftAt());

        assertNull(hostTest.getActiveRoom());
        assertNull(participantTest.getActiveRoom());
    }

    @Test
    @DisplayName("Prevent participants from closing the room")
    void closeRoom_givenParticipant() {
        // When / Then
        assertThrows(
            ResponseStatusException.class,
            () -> service.closeRoom("Alice", null, "ABC123")
        );

        assertEquals(RoomState.ACTIVE, roomTest.getState());
        assertNull(roomTest.getClosedAt());
    }

    @Test
    @DisplayName("Get the room queue as track DTOs")
    void getRoomQueueTest() {
        // Given
        RoomTrack hostTrack = new RoomTrack(
            hostRoomUser, tracksTest[0]
        );

        RoomTrack participantTrack = new RoomTrack(
            participantRoomUser, tracksTest[1]
        );

        roomTest.getQueue().addAsHost(hostTrack);
        roomTest.getQueue().addAsParticipant(
            participantTrack, participantRoomUser
        );

        List<TrackDTO> expected = List.of(
            trackMapper.toDTO(tracksTest[0]),
            trackMapper.toDTO(tracksTest[1])
        );

        when(trackService.getTrackDTOsByIds(List.of(0L, 1L)))
            .thenReturn(expected);

        // When
        List<TrackDTO> result =
            service.getRoomQueue("Alice", null, 1L);

        // Then
        assertEquals(expected, result);
        verify(trackService).getTrackDTOsByIds(List.of(0L, 1L));
    }

    @Test
    @DisplayName("Add a participant request to the fair priority queue")
    void addTrackAsParticipantTest() {
        // Given
        TrackDTO dto = trackMapper.toDTO(tracksTest[0]);

        when(trackService.getTrackById(0L))
            .thenReturn(tracksTest[0]);

        // When
        service.addTrackAsParticipant(
            "Alice", null, 1L, dto
        );

        // Then
        assertEquals(1, roomTest.getQueue().getQueue().size());

        RoomTrack added = roomTest.getQueue().getQueue().getFirst();

        assertSame(tracksTest[0], added.getTrack());
        assertSame(participantRoomUser, added.getUser());
        assertNotNull(added.getAddedAt());

        verify(trackService).getTrackById(0L);
    }

    @Test
    @DisplayName("Add a host request with priority over participant requests")
    void addTrackAsHostTest() {
        // Given
        TrackDTO participantDTO = trackMapper.toDTO(tracksTest[0]);
        TrackDTO hostDTO = trackMapper.toDTO(tracksTest[1]);

        when(trackService.getTrackById(0L))
            .thenReturn(tracksTest[0]);

        when(trackService.getTrackById(1L))
            .thenReturn(tracksTest[1]);

        service.addTrackAsParticipant(
            "Alice", null, 1L, participantDTO
        );

        // When
        service.addTrackAsHost("Host", 1L, hostDTO);

        // Then
        List<RoomTrack> result = roomTest.getQueue().getQueue();

        assertEquals(2, result.size());

        assertSame(tracksTest[1], result.get(0).getTrack());
        assertSame(hostRoomUser, result.get(0).getUser());

        assertSame(tracksTest[0], result.get(1).getTrack());
        assertSame(participantRoomUser, result.get(1).getUser());

        assertNotNull(result.get(0).getAddedAt());
    }

    @Test
    @DisplayName("Reject participant attempts to add host tracks")
    void addTrackAsHost_givenParticipant() {
        // Given
        TrackDTO dto = trackMapper.toDTO(tracksTest[0]);

        // When / Then
        assertThrows(
            AccessDeniedException.class,
            () -> service.addTrackAsHost("Alice", 1L, dto)
        );

        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Get the next track when requested by the host")
    void getNextTrackFromQueueTest() {
        // Given
        TrackDisplayDTO expected =
            trackMapper.toDisplayDTO(tracksTest[0]);

        when(trackService.getTrackDTOById(0L))
            .thenReturn(expected);

        // When
        TrackDisplayDTO result =
            service.getNextTrackFromQueue("Host", 1L);

        // Then
        assertEquals(expected, result);
        assertEquals(0L, result.id());

        assertSame(
            tracksTest[0],
            roomTest.getQueue().getCurrentTrack().getTrack()
        );

        verify(trackService).getTrackDTOById(0L);
    }

    @Test
    @DisplayName("Get the previous track when requested by the host")
    void getPreviousTrackFromQueueTest() {
        // Given
        roomTest.getQueue().next();
        roomTest.getQueue().next();

        TrackDisplayDTO expected =
            trackMapper.toDisplayDTO(tracksTest[0]);

        when(trackService.getTrackDTOById(0L))
            .thenReturn(expected);

        // When
        TrackDisplayDTO result =
            service.getPreviousTrackFromQueue("Host", 1L);

        // Then
        assertEquals(expected, result);
        assertEquals(0L, result.id());

        assertSame(
            tracksTest[0],
            roomTest.getQueue().getCurrentTrack().getTrack()
        );
    }

    @Test
    @DisplayName("Check whether the host can advance or return to previous tracks")
    void queueNavigationTest() {
        // When
        boolean initialNext = service.queueHasNext("Host", 1L);
        boolean initialPrevious = service.queueHasPrevious("Host", 1L);

        roomTest.getQueue().next();
        roomTest.getQueue().next();

        boolean next = service.queueHasNext("Host", 1L);
        boolean previous = service.queueHasPrevious("Host", 1L);

        // Then
        assertTrue(initialNext);
        assertFalse(initialPrevious);

        assertTrue(next);
        assertTrue(previous);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "next", "previous", "hasNext", "hasPrevious"
    })
    @DisplayName("Reject participant attempts to control room playback")
    void roomPlayback_givenParticipant(String operation) {
        // When / Then
        assertThrows(
            AccessDeniedException.class,
            () -> {
                switch (operation) {
                    case "next" ->
                        service.getNextTrackFromQueue("Alice", 1L);

                    case "previous" ->
                        service.getPreviousTrackFromQueue("Alice", 1L);

                    case "hasNext" ->
                        service.queueHasNext("Alice", 1L);

                    case "hasPrevious" ->
                        service.queueHasPrevious("Alice", 1L);
                }
            }
        );
    }

    @Test
    @DisplayName("Get the currently playing track for a room participant")
    void getCurrentPlayingTest() {
        // Given
        roomTest.getQueue().next();

        TrackDisplayDTO expected =
            trackMapper.toDisplayDTO(tracksTest[0]);

        when(trackService.getTrackDTOById(0L))
            .thenReturn(expected);

        // When
        TrackDisplayDTO result =
            service.getCurrentPlaying("Alice", null, 1L);

        // Then
        assertEquals(expected, result);
        assertEquals(0L, result.id());

        verify(trackService).getTrackDTOById(0L);
    }

    @Test
    @DisplayName("Return null when the room has no current track")
    void getCurrentPlaying_givenNoActiveTrack() {
        // When
        TrackDisplayDTO result =
            service.getCurrentPlaying("Alice", null, 1L);

        // Then
        assertNull(result);
        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Get the rooms associated with a user")
    void getUsersRoomsTest() {
        // Given
        when(repository.findByParticipants_UsernameOrderByCreatedAt("Host"))
            .thenReturn(List.of(roomTest));

        // When
        List<RoomDTO> result = service.getUsersRooms("Host");

        // Then
        assertEquals(1, result.size());

        RoomDTO dto = result.getFirst();

        assertEquals(roomTest.getId(), dto.id());
        assertEquals("ABC123", dto.code());
        assertEquals("You", dto.hostName());
        assertEquals(RoomUserRole.HOST, dto.role());
        assertEquals(1, dto.numberOfParticipants());
    }

    @Test
    @DisplayName("Get paginated room participants")
    void getRoomParticipantsTest() {
        // Given
        Pageable pageable = PageRequest.of(0, 1);

        // When
        Page<RoomUserDTO> result =
            service.getRoomParticipants("Host", 1L, pageable);

        // Then
        assertEquals(2, result.getTotalElements());
        assertEquals(1, result.getContent().size());
        assertEquals(2, result.getTotalPages());

        RoomUserDTO first = result.getContent().getFirst();

        assertEquals("Host", first.username());
        assertEquals(RoomUserRole.HOST, first.role());
        assertTrue(first.connected());
    }

    @Test
    @DisplayName("Reject participant attempts to retrieve the participant list")
    void getRoomParticipants_givenParticipant() {
        // When / Then
        assertThrows(
            AccessDeniedException.class,
            () -> service.getRoomParticipants(
                "Alice", 1L, PageRequest.of(0, 10)
            )
        );
    }

    @Test
    @DisplayName("Get the playback history of a room")
    void getRoomPlayedSongsTest() {
        // Given
        roomTest.getQueue().next();
        roomTest.getQueue().next();

        // When
        List<RoomTrackDTO> result =
            service.getRoomPlayedSongs("Alice", 1L);

        // Then
        assertEquals(1, result.size());

        RoomTrackDTO first = result.getFirst();

        assertEquals(0L, first.track().id());
        assertEquals(
            roomTest.getQueue().getPlaybackHistory().getFirst().getState(),
            first.state()
        );

        assertNotNull(first.playedAt());
    }

    @Test
    @DisplayName("Get only tracks belonging to the participant")
    void getUserAddedSongsTest() {
        // Given
        RoomTrack aliceTrack = new RoomTrack(
            participantRoomUser, tracksTest[0]
        );

        RoomTrack hostTrack = new RoomTrack(
            hostRoomUser, tracksTest[1]
        );

        roomTest.getQueue().addAsParticipant(
            aliceTrack, participantRoomUser
        );

        roomTest.getQueue().addAsHost(hostTrack);

        roomTest.getQueue().next();
        roomTest.getQueue().next();
        roomTest.getQueue().next();

        // When
        List<RoomTrackDTO> result =
            service.getUserAddedSongs("Alice", 1L);

        // Then
        assertEquals(1, result.size());
        assertEquals(0L, result.getFirst().track().id());
        assertEquals("Alice", result.getFirst().user().username());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "getQueue", "addParticipant", "current",
        "playedSongs", "addedSongs"
    })
    @DisplayName("Reject operations when the user does not belong to the room")
    void userNotInRoomTest(String operation) {
        // Given
        TrackDTO dto = trackMapper.toDTO(tracksTest[0]);

        // When / Then
        assertThrows(
            UserNotInRoomException.class,
            () -> {
                switch (operation) {
                    case "getQueue" ->
                        service.getRoomQueue("Unknown", null, 1L);

                    case "addParticipant" ->
                        service.addTrackAsParticipant(
                            "Unknown", null, 1L, dto
                        );

                    case "current" ->
                        service.getCurrentPlaying(
                            "Unknown", null, 1L
                        );

                    case "playedSongs" ->
                        service.getRoomPlayedSongs("Unknown", 1L);

                    case "addedSongs" ->
                        service.getUserAddedSongs("Unknown", 1L);
                }
            }
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "getRoom", "join", "getQueue", "next"
    })
    @DisplayName("Throw an exception when the requested room does not exist")
    void roomNotFoundTest(String operation) {
        // Given
        Long unknownId = Long.MAX_VALUE;

        when(userService.getActiveUserByUsername("Alice"))
            .thenReturn(participantTest);

        // When / Then
        assertThrows(
            RoomNotFoundException.class,
            () -> {
                switch (operation) {
                    case "getRoom" ->
                        service.getRoomForUser(
                            "Host", null, "UNKNOWN"
                        );

                    case "join" ->
                        service.joinRoomAsRegistered(
                            "UNKNOWN", "Alice"
                        );

                    case "getQueue" ->
                        service.getRoomQueue(
                            "Host", null, unknownId
                        );

                    case "next" ->
                        service.getNextTrackFromQueue(
                            "Host", unknownId
                        );
                }
            }
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {"getQueue", "addParticipant", "addHost", "next", "previous", "hasNext", "hasPrevious", "current"})
    @DisplayName("Reject playback operations when the room is closed")
    void roomPlayback_givenClosedRoom(String operation) {
        // Given
        roomTest.setState(RoomState.CLOSED);
        TrackDTO dto = trackMapper.toDTO(tracksTest[0]);

        // When / Then
        assertThrows(RoomNotFoundException.class, () -> {
            switch (operation) {
                case "getQueue" -> service.getRoomQueue("Alice", null, 1L);
                case "addParticipant" -> service.addTrackAsParticipant("Alice", null, 1L, dto);
                case "addHost" -> service.addTrackAsHost("Host", 1L, dto);
                case "next" -> service.getNextTrackFromQueue("Host", 1L);
                case "previous" -> service.getPreviousTrackFromQueue("Host", 1L);
                case "hasNext" -> service.queueHasNext("Host", 1L);
                case "hasPrevious" -> service.queueHasPrevious("Host", 1L);
                case "current" -> service.getCurrentPlaying("Alice", null, 1L);
            }
        });

        verifyNoInteractions(trackService);
    }

    @ParameterizedTest
    @ValueSource(strings = {"getQueue", "addParticipant", "current"})
    @DisplayName("Reject room operations from disconnected participants")
    void roomPlayback_givenDisconnectedParticipant(String operation) {
        // Given
        participantRoomUser.setConnected(false);
        TrackDTO dto = trackMapper.toDTO(tracksTest[0]);

        // When / Then
        assertThrows(UserNotInRoomException.class, () -> {
            switch (operation) {
                case "getQueue" -> service.getRoomQueue("Alice", null, 1L);
                case "addParticipant" -> service.addTrackAsParticipant("Alice", null, 1L, dto);
                case "current" -> service.getCurrentPlaying("Alice", null, 1L);
            }
        });

        verifyNoInteractions(trackService);
    }

    @ParameterizedTest
    @ValueSource(strings = {"addHost", "next", "previous", "hasNext", "hasPrevious"})
    @DisplayName("Reject playback operations from a disconnected host")
    void roomPlayback_givenDisconnectedHost(String operation) {
        // Given
        hostRoomUser.setConnected(false);
        TrackDTO dto = trackMapper.toDTO(tracksTest[0]);

        // When / Then
        assertThrows(UserNotInRoomException.class, () -> {
            switch (operation) {
                case "addHost" -> service.addTrackAsHost("Host", 1L, dto);
                case "next" -> service.getNextTrackFromQueue("Host", 1L);
                case "previous" -> service.getPreviousTrackFromQueue("Host", 1L);
                case "hasNext" -> service.queueHasNext("Host", 1L);
                case "hasPrevious" -> service.queueHasPrevious("Host", 1L);
            }
        });

        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Return null when the room has no available tracks")
    void getNextTrackFromQueue_givenEmptyQueue() {
        // Given
        playlistTest.setTracks(new ArrayList<>());

        Room emptyRoom = new Room(hostTest, playlistTest);
        emptyRoom.setId(1L);
        emptyRoom.setCode("ABC123");

        hostRoomUser.setRoom(emptyRoom);
        emptyRoom.getParticipants().add(hostRoomUser);

        when(repository.findById(1L)).thenReturn(Optional.of(emptyRoom));

        // When
        TrackDisplayDTO result = service.getNextTrackFromQueue("Host", 1L);

        // Then
        assertNull(result);
        assertNull(emptyRoom.getQueue().getCurrentTrack());
        assertFalse(service.queueHasNext("Host", 1L));

        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Return null when there is no previous track")
    void getPreviousTrackFromQueue_givenEmptyHistory() {
        // When
        TrackDisplayDTO result = service.getPreviousTrackFromQueue("Host", 1L);

        // Then
        assertNull(result);
        assertFalse(service.queueHasPrevious("Host", 1L));

        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Allow connected guests to access the room queue")
    void getRoomQueue_givenConnectedGuest() {
        // Given
        RoomUser guest = new RoomUser();
        guest.setUsername("_Charlie");
        guest.setGuestToken("guest-token");
        guest.setConnected(true);
        guest.setRole(RoomUserRole.PARTICIPANT);
        guest.setRoom(roomTest);

        roomTest.getParticipants().add(guest);

        when(trackService.getTrackDTOsByIds(List.of())).thenReturn(List.of());

        // When
        List<TrackDTO> result = service.getRoomQueue(null, "guest-token", 1L);

        // Then
        assertNotNull(result);
        assertTrue(result.isEmpty());

        verify(trackService).getTrackDTOsByIds(List.of());
    }

    @Test
    @DisplayName("Reject room access from a disconnected guest")
    void getRoomQueue_givenDisconnectedGuest() {
        // Given
        RoomUser guest = new RoomUser();
        guest.setUsername("_Charlie");
        guest.setGuestToken("guest-token");
        guest.setConnected(false);
        guest.setRole(RoomUserRole.PARTICIPANT);
        guest.setRoom(roomTest);

        roomTest.getParticipants().add(guest);

        // When / Then
        assertThrows(UserNotInRoomException.class, () -> service.getRoomQueue(null, "guest-token", 1L));

        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Prevent guest usernames from being used as registered identities")
    void getRoomQueue_givenGuestUsernameAsRegisteredUser() {
        // Given
        RoomUser guest = new RoomUser();
        guest.setUsername("_Charlie");
        guest.setGuestToken("guest-token");
        guest.setConnected(true);
        guest.setRole(RoomUserRole.PARTICIPANT);
        guest.setRoom(roomTest);

        roomTest.getParticipants().add(guest);

        // When / Then
        assertThrows(UserNotInRoomException.class, () -> service.getRoomQueue("_Charlie", null, 1L));

        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Prevent registered users from being identified by a guest token")
    void getRoomQueue_givenGuestTokenOfRegisteredUser() {
        // Given
        participantRoomUser.setGuestToken("guest-token");

        // When / Then
        assertThrows(UserNotInRoomException.class, () -> service.getRoomQueue(null, "guest-token", 1L));

        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Allow former participants to retrieve the playback history of a closed room")
    void getRoomPlayedSongs_givenClosedRoom() {
        // Given
        roomTest.getQueue().next();
        roomTest.getQueue().next();

        roomTest.setState(RoomState.CLOSED);
        participantRoomUser.setConnected(false);

        // When
        List<RoomTrackDTO> result = service.getRoomPlayedSongs("Alice", 1L);

        // Then
        assertEquals(1, result.size());
        assertEquals(0L, result.getFirst().track().id());
    }

    @Test
    @DisplayName("Get the number of active rooms")
    void getNumberOfActiveRooms_successfully() {
        // Given
        when(repository.countByState(RoomState.ACTIVE)).thenReturn(3);

        // When
        int result = service.getNumberOfActiveRooms();

        // Then
        assertEquals(3, result);
        verify(repository, times(1)).countByState(RoomState.ACTIVE);
    }
}
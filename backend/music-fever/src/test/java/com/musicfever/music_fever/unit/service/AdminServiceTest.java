package com.musicfever.music_fever.unit.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;

import com.musicfever.music_fever.dto.inbox.InboxMessageDTO;
import com.musicfever.music_fever.dto.overview.AdminOverviewDTO;
import com.musicfever.music_fever.dto.overview.UsersOverviewDTO;
import com.musicfever.music_fever.dto.track.AdminTrackDTO;
import com.musicfever.music_fever.dto.user.AdminUserDTO;
import com.musicfever.music_fever.enums.TrackStatus;
import com.musicfever.music_fever.service.AdminService;
import com.musicfever.music_fever.service.InboxService;
import com.musicfever.music_fever.service.RoomService;
import com.musicfever.music_fever.service.TrackService;
import com.musicfever.music_fever.service.UserService;

public class AdminServiceTest {

    // Mocks and tools
    AdminService service;
    UserService userService;
    TrackService trackService;
    InboxService inboxService;
    RoomService roomService;

    // Test objects
    Pageable pageable;
    private static final String ADMIN = "Admin";
    private static final String USER = "Alice";

    @BeforeEach
    void setup() {
        // Given
        userService = mock(UserService.class);
        trackService = mock(TrackService.class);
        inboxService = mock(InboxService.class);
        roomService = mock(RoomService.class);

        service = new AdminService(
            userService,
            trackService,
            inboxService,
            roomService
        );

        pageable = PageRequest.of(0, 10);

        when(userService.checkIfActiveUserIsAdmin(ADMIN))
            .thenReturn(true);

        when(userService.checkIfActiveUserIsAdmin(USER))
            .thenReturn(false);
    }

    @Test
    @DisplayName("Get the administrator overview with the correct statistics")
    void getAdminOverview_successfully() {
        // Given
        when(userService.getNumberOfUsers()).thenReturn(100);
        when(trackService.getNumberOfBlockedTracks()).thenReturn(15);
        when(inboxService.getNumberOfUnreadMessages()).thenReturn(8);
        when(roomService.getNumberOfActiveRooms()).thenReturn(4);

        // When
        AdminOverviewDTO result = service.getAdminOverview(ADMIN);

        // Then
        assertNotNull(result);

        verify(userService).getNumberOfUsers();
        verify(trackService).getNumberOfBlockedTracks();
        verify(inboxService).getNumberOfUnreadMessages();
        verify(roomService).getNumberOfActiveRooms();
    }

    @Test
    @DisplayName("Get the user overview with the correct statistics")
    void getUsersOverview_successfully() {
        // Given
        when(userService.getNumberOfUsers()).thenReturn(100);
        when(userService.getNumberOfAdmins()).thenReturn(5);

        // When
        UsersOverviewDTO result = service.getUsersOverview(ADMIN);

        // Then
        assertNotNull(result);

        verify(userService, times(2)).getNumberOfUsers();
        verify(userService).getNumberOfAdmins();
    }

    @Test
    @DisplayName("Get the administrator inbox")
    void getInbox_successfully() {
        // Given
        Page<InboxMessageDTO> expected = new PageImpl<>(List.of());

        when(inboxService.getInboxPage("UNREAD", pageable))
            .thenReturn(expected);

        // When
        Page<InboxMessageDTO> result =
            service.getInbox(ADMIN, "UNREAD", pageable);

        // Then
        assertSame(expected, result);
        verify(inboxService).getInboxPage("UNREAD", pageable);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "NULL"})
    @DisplayName("Get users without a search string")
    void getUsers_withoutSearch(String search) {
        // Given
        if (search.equals("NULL")) {
            search = null;
        }

        Page<AdminUserDTO> expected = new PageImpl<>(List.of());

        when(userService.getUsersPage("USER", pageable))
            .thenReturn(expected);

        // When
        Page<AdminUserDTO> result =
            service.getUsers(ADMIN, search, "USER", pageable);

        // Then
        assertSame(expected, result);
        verify(userService).getUsersPage("USER", pageable);
        verify(userService, never()).getUserSearch(
            anyString(), anyString(), any(Pageable.class)
        );
    }

    @Test
    @DisplayName("Search users with a role filter")
    void getUsers_withSearch() {
        // Given
        Page<AdminUserDTO> expected = new PageImpl<>(List.of());

        when(userService.getUserSearch("Alice", "USER", pageable))
            .thenReturn(expected);

        // When
        Page<AdminUserDTO> result =
            service.getUsers(ADMIN, "Alice", "USER", pageable);

        // Then
        assertSame(expected, result);
        verify(userService).getUserSearch("Alice", "USER", pageable);
        verify(userService, never()).getUsersPage(
            anyString(), any(Pageable.class)
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "NULL"})
    @DisplayName("Get tracks without a search string")
    void getTracks_withoutSearch(String search) {
        // Given
        if (search.equals("NULL")) {
            search = null;
        }

        Page<AdminTrackDTO> expected = new PageImpl<>(List.of());

        when(trackService.getTracksByFilter(
            TrackStatus.BLOCKED, pageable
        )).thenReturn(expected);

        // When
        Page<AdminTrackDTO> result = service.getTracks(
            ADMIN, search, TrackStatus.BLOCKED, pageable
        );

        // Then
        assertSame(expected, result);
        verify(trackService).getTracksByFilter(
            TrackStatus.BLOCKED, pageable
        );
    }

    @Test
    @DisplayName("Search tracks with a status filter")
    void getTracks_withSearch() {
        // Given
        Page<AdminTrackDTO> expected = new PageImpl<>(List.of());

        when(trackService.getTracksBySearch(
            "Test", TrackStatus.AVAILABLE, pageable
        )).thenReturn(expected);

        // When
        Page<AdminTrackDTO> result = service.getTracks(
            ADMIN, "Test", TrackStatus.AVAILABLE, pageable
        );

        // Then
        assertSame(expected, result);
        verify(trackService).getTracksBySearch(
            "Test", TrackStatus.AVAILABLE, pageable
        );
    }

    @Test
    @DisplayName("Change a track status as administrator")
    void changeTrackStatus_successfully() {
        // When
        service.changeTrackStatus(ADMIN, 1L);

        // Then
        verify(trackService).changeStatus(1L);
    }

    @Test
    @DisplayName("Grant administrator permissions to a user")
    void makeAdmin_successfully() {
        // When
        service.makeAdmin(ADMIN, 1L);

        // Then
        verify(userService).makeAdmin(1L);
    }

    @Test
    @DisplayName("Mark an inbox message as read")
    void markInboxAsRead_successfully() {
        // When
        service.markInboxAsRead(ADMIN, 1L);

        // Then
        verify(inboxService).setInboxMessageToRead(1L);
    }

    @Test
    @DisplayName("Mark an inbox message as resolved")
    void markInboxAsResolved_successfully() {
        // When
        service.markInboxAsResolved(ADMIN, 1L);

        // Then
        verify(inboxService).setInboxMessageToResolved(1L);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "overview",
        "usersOverview",
        "inbox",
        "users",
        "tracks",
        "changeStatus",
        "makeAdmin",
        "markRead",
        "markResolved"
    })
    @DisplayName("Reject all administrator operations from regular users")
    void adminOperations_accessDenied(String operation) {
        // When / Then
        assertThrows(AccessDeniedException.class, () -> {
            switch (operation) {
                case "overview" -> service.getAdminOverview(USER);
                case "usersOverview" -> service.getUsersOverview(USER);
                case "inbox" -> service.getInbox(USER, null, pageable);
                case "users" -> service.getUsers(USER, null, null, pageable);
                case "tracks" -> service.getTracks(USER, null, null, pageable);
                case "changeStatus" -> service.changeTrackStatus(USER, 1L);
                case "makeAdmin" -> service.makeAdmin(USER, 1L);
                case "markRead" -> service.markInboxAsRead(USER, 1L);
                case "markResolved" -> service.markInboxAsResolved(USER, 1L);
            }
        });

        verify(userService).checkIfActiveUserIsAdmin(USER);
        verifyNoInteractions(trackService, inboxService, roomService);
    }
}
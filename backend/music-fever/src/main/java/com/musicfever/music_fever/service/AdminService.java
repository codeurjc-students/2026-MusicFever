package com.musicfever.music_fever.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.musicfever.music_fever.dto.inbox.InboxMessageDTO;
import com.musicfever.music_fever.dto.overview.AdminOverviewDTO;
import com.musicfever.music_fever.dto.overview.UsersOverviewDTO;
import com.musicfever.music_fever.dto.track.AdminTrackDTO;
import com.musicfever.music_fever.dto.user.AdminUserDTO;
import com.musicfever.music_fever.enums.TrackStatus;

@Service
public class AdminService {
    private final UserService userService;
    private final TrackService trackService;
    private final InboxService inboxService;
    private final RoomService roomService;

    public AdminService(UserService userService, TrackService trackService, InboxService inboxService, 
        RoomService roomService) {
        this.userService = userService;
        this.trackService = trackService;
        this.inboxService = inboxService;
        this.roomService = roomService;
    }

    private void checkIfActiveUserIsAdmin(String name){
        if (!this.userService.checkIfActiveUserIsAdmin(name)) {
            throw new AccessDeniedException("User is not allowed to perform this action");
        }
    }

    public AdminOverviewDTO getAdminOverview(String name) {
        checkIfActiveUserIsAdmin(name);
        return new AdminOverviewDTO(
            this.userService.getNumberOfUsers(),
            this.trackService.getNumberOfBlockedTracks(),
            this.inboxService.getNumberOfUnreadMessages(),
            this.roomService.getNumberOfActiveRooms()
        );
    }

    public UsersOverviewDTO getUsersOverview(String name) {
        checkIfActiveUserIsAdmin(name);
        return new UsersOverviewDTO(
            this.userService.getNumberOfUsers(),
            this.userService.getNumberOfUsers(),
            0,
            this.userService.getNumberOfAdmins()
        );
    }

    public Page<InboxMessageDTO> getInbox(String name, String filter, Pageable pageable) {
        checkIfActiveUserIsAdmin(name);
        return this.inboxService.getInboxPage(filter, pageable);
    }

    public Page<AdminUserDTO> getUsers(String name, String search, String role, Pageable pageable) {
        checkIfActiveUserIsAdmin(name);

        if (search == null || search.isEmpty()) {
            return this.userService.getUsersPage(role, pageable);
        } else {
            return this.userService.getUserSearch(search, role, pageable);
        }
    }

    public Page<AdminTrackDTO> getTracks(String name, String search, TrackStatus filter, Pageable pageable) {
        checkIfActiveUserIsAdmin(name);

        if (search == null || search.isEmpty()) {
            return this.trackService.getTracksByFilter(filter, pageable);
        } else {
            return this.trackService.getTracksBySearch(search, filter, pageable);
        }
    }

    public void changeTrackStatus(String name, Long trackId) {
        checkIfActiveUserIsAdmin(name);
        this.trackService.changeStatus(trackId);
    }

    public void makeAdmin(String name, Long userId) {
        checkIfActiveUserIsAdmin(name);
        this.userService.makeAdmin(userId);
    }

    public void markInboxAsRead(String name, Long inboxId) {
        checkIfActiveUserIsAdmin(name);
        this.inboxService.setInboxMessageToRead(inboxId);
    }

    public void markInboxAsResolved(String name, Long inboxId) {
        checkIfActiveUserIsAdmin(name);
        this.inboxService.setInboxMessageToResolved(inboxId);
    }
}

package com.musicfever.music_fever.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.musicfever.music_fever.dto.inbox.InboxMessageDTO;
import com.musicfever.music_fever.dto.overview.AdminOverviewDTO;
import com.musicfever.music_fever.dto.overview.UsersOverviewDTO;
import com.musicfever.music_fever.dto.track.AdminTrackDTO;
import com.musicfever.music_fever.dto.user.AdminUserDTO;
import com.musicfever.music_fever.enums.TrackStatus;
import com.musicfever.music_fever.service.AdminService;

import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.security.core.Authentication;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;


@RestController 
@Tag(name = "Admins", description = "Endpoints for managing admin actions")
@RequestMapping("/api/v1/admin")
public class AdminController {
    private final AdminService service;

    public AdminController(AdminService adminService){
        this.service = adminService;
    }

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewDTO> getAdminOverview(Authentication auth) {
        return ResponseEntity.ok(this.service.getAdminOverview(auth.getName()));
    }

    @GetMapping("/overview/users")
    public ResponseEntity<UsersOverviewDTO> getUsersOverview(Authentication auth) {
        return ResponseEntity.ok(this.service.getUsersOverview(auth.getName()));
    }

    @GetMapping("/inbox")
    public Page<InboxMessageDTO> getInbox(Authentication auth, @RequestParam(required = false) String filter, Pageable pageable) {
        return this.service.getInbox(auth.getName(), filter, pageable);
    }

    @GetMapping("/users")
    public Page<AdminUserDTO> getUsers(Authentication auth, @RequestParam(required = false) String search, 
        @RequestParam(required = false) String role, Pageable pageable
    ) {
        return this.service.getUsers(auth.getName(), search, role, pageable);
    }

    @GetMapping("/tracks")
    public Page<AdminTrackDTO> getTracks(Authentication auth, @RequestParam(required = false) String search, 
        @RequestParam(required = false) TrackStatus filter, Pageable pageable
    ) {
        return this.service.getTracks(auth.getName(), search, filter, pageable);
    }

    @PostMapping("/track/{id}")
    public ResponseEntity<Void> changeTrackStatus(Authentication auth, @PathVariable("id") Long trackId) {
        this.service.changeTrackStatus(auth.getName(), trackId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/user/{id}")
    public ResponseEntity<Void> makeAdmin(Authentication auth, @PathVariable("id") Long userId) {
        this.service.makeAdmin(auth.getName(), userId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/inbox/{id}/read")
    public ResponseEntity<Void> markInboxAsRead(Authentication auth, @PathVariable("id") Long inboxId) {
        this.service.markInboxAsRead(auth.getName(), inboxId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/inbox/{id}/resolved")
    public ResponseEntity<Void> markInboxAsResolved(Authentication auth, @PathVariable("id") Long inboxId) {
        this.service.markInboxAsResolved(auth.getName(), inboxId);
        return ResponseEntity.ok().build();
    }
}

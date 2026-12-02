package com.musicfever.music_fever.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;

import com.musicfever.music_fever.dto.room.RoomDTO;
import com.musicfever.music_fever.service.RoomService;

import org.springframework.web.bind.annotation.RequestBody;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotNull;

import java.time.Duration;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;


@RestController 
@Tag(name = "Rooms", description = "Endpoints for managing all rooms of the application")
@RequestMapping("/api/v1/rooms")
public class RoomController {
    private final RoomService service;

    public RoomController(RoomService roomService){
        this.service = roomService;
    }

    @PostMapping("/join")
    public ResponseEntity<Void> joinRoom(Authentication auth, @RequestBody JoinRoomDTO dto, @CookieValue(name = "guestToken", required = false) String guestToken) {
        if (auth != null && auth.isAuthenticated()) {
            this.service.joinRoomAsRegistered(dto.code(), auth.getName());
            return ResponseEntity.ok().build();
        } else {
            String token = this.service.joinRoomAsGuest(dto.code(), dto.username(), guestToken);

            ResponseCookie cookie = ResponseCookie
                .from("guestToken", token)
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ofDays(7))
                .build();

            return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .build();
        }
        
    }

    @PostMapping("/create")
    public RoomDTO createRoom(Authentication auth, @RequestBody CreateRoomDTO dto) {
        return this.service.createRoom(auth.getName(), dto.playlistId);
    }

    @GetMapping("/active")
    public ResponseEntity<Map<String, String>> getActiveRoom(Authentication auth, @CookieValue(name = "guestToken", required = false) String guestToken) {
        String username = auth != null && auth.isAuthenticated()
                ? auth.getName()
                : null;

        return this.service.getActiveRoom(username, guestToken)
                .map(code -> ResponseEntity.ok(Map.of("code", code)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }
    
    // DTOs
    public record JoinRoomDTO(String code, String username) {}
    public record CreateRoomDTO(@NotNull Long playlistId) {}
}

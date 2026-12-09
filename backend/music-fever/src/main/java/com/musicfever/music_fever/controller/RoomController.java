package com.musicfever.music_fever.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.musicfever.music_fever.dto.room.RoomDTO;
import com.musicfever.music_fever.dto.room.RoomTrackDTO;
import com.musicfever.music_fever.dto.room.RoomUserDTO;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.service.RoomService;

import org.springframework.web.bind.annotation.RequestBody;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotNull;

import java.time.Duration;
import java.util.List;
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
                .sameSite("None")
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

    @GetMapping("/active/code")
    public ResponseEntity<Map<String, String>> getActiveRoom(Authentication auth, @CookieValue(name = "guestToken", required = false) String guestToken) {
        String username = null;
        if (auth != null && auth.isAuthenticated()) {
            username = auth.getName();
        }

        return this.service.getActiveRoom(username, guestToken)
                .map(code -> ResponseEntity.ok(Map.of("code", code)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/{code}")
    public RoomDTO getRoomByCode(Authentication auth, @PathVariable String code, @CookieValue(name = "guestToken", required = false) String guestToken) {
        String username = null;

        if (auth != null && auth.isAuthenticated()) {
            username = auth.getName();
        }

        return this.service.getRoomForUser(username, guestToken, code);
    }

    @PostMapping("/leave-room")
    public ResponseEntity<Void> leaveRoom(Authentication auth, 
        @CookieValue(name = "guestToken", required = false) String guestToken, @RequestBody ExitRoomDTO dto) {
        String username = null;

        if (auth != null && auth.isAuthenticated()) {
            username = auth.getName();
        }
        this.service.leaveRoom(username, guestToken, dto.code());
        return ResponseEntity.ok().build();
    }

    @PostMapping("/close-room")
    public ResponseEntity<Void> closeRoom(Authentication auth, 
        @CookieValue(name = "guestToken", required = false) String guestToken, @RequestBody ExitRoomDTO dto) {
        String username = null;

        if (auth != null && auth.isAuthenticated()) {
            username = auth.getName();
        }
        this.service.closeRoom(username, guestToken, dto.code());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}/queue")
    public List<TrackDTO> getRoomQueue(Authentication auth, 
        @CookieValue(name = "guestToken", required = false) String guestToken, @PathVariable Long id) {
        String username = null;

        if (auth != null && auth.isAuthenticated()) {
            username = auth.getName();
        }

        return this.service.getRoomQueue(username, guestToken, id);
    }

    @GetMapping("/{id}/playing")
    public TrackDisplayDTO getCurrentTrack(Authentication auth, 
        @CookieValue(name = "guestToken", required = false) String guestToken, @PathVariable Long id){
        String username = null;

        if (auth != null && auth.isAuthenticated()) {
            username = auth.getName();
        }

        return this.service.getCurrentPlaying(username, guestToken, id);
    }
    

    @PostMapping("/{id}/add-as-participant")
    public ResponseEntity<Void> addTrackAsAParticipant(Authentication auth, 
        @CookieValue(name = "guestToken", required = false) String guestToken, @PathVariable Long id, @RequestBody TrackDTO dto) {
        String username = null;

        if (auth != null && auth.isAuthenticated()) {
            username = auth.getName();
        }

        this.service.addTrackAsParticipant(username, guestToken, id, dto);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/add-as-host")
    public ResponseEntity<Void> addTrackAsHost(Authentication auth, @PathVariable Long id, @RequestBody TrackDTO dto) {
        this.service.addTrackAsHost(auth.getName(), id, dto);
        return ResponseEntity.ok().build();
    }
    
    @PostMapping("/{id}/next")
    public TrackDisplayDTO getNextRoomTrack(Authentication auth, @PathVariable Long id) {
        String username = null;

        if (auth != null && auth.isAuthenticated()) {
            username = auth.getName();
        }

        return this.service.getNextTrackFromQueue(username, id);
    }

    @PostMapping("/{id}/previous")
    public TrackDisplayDTO getPreviousRoomTrack(Authentication auth, @PathVariable Long id) {
        return this.service.getPreviousTrackFromQueue(auth.getName(), id);
    }

    @GetMapping("/{id}/has-next")
    public ResponseEntity<Boolean> queueHasNext(Authentication auth, @PathVariable Long id) {
        return ResponseEntity.ok(this.service.queueHasNext(auth.getName(), id));
    }
    
    @GetMapping("/{id}/has-previous")
    public ResponseEntity<Boolean> queueHasPrevious(Authentication auth, @PathVariable Long id) {
        return ResponseEntity.ok( this.service.queueHasPrevious(auth.getName(), id));
    }

    @GetMapping("/{id}/participants")
    public Page<RoomUserDTO> getParticipants(Authentication auth, @PathVariable Long id, Pageable pageable) {
        return this.service.getRoomParticipants(auth.getName(), id, pageable);
    }

    @GetMapping("/{id}/played-songs")
    public ResponseEntity<List<RoomTrackDTO>> getPlayedSongs(Authentication auth, @PathVariable Long id) {
        return ResponseEntity.ok(this.service.getRoomPlayedSongs(auth.getName(), id));
    }
    
    @GetMapping("/{id}/my-songs")
    public ResponseEntity<List<RoomTrackDTO>> getMyAddedSongs(Authentication auth, @PathVariable Long id) {
        return ResponseEntity.ok(this.service.getUserAddedSongs(auth.getName(), id));
    }
    
    // DTOs
    public record JoinRoomDTO(String code, String username) {}
    public record CreateRoomDTO(@NotNull Long playlistId) {}
    public record ExitRoomDTO(@NotNull String code){}
}

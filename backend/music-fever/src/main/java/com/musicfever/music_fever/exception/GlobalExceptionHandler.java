package com.musicfever.music_fever.exception;

import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RoomNotFoundException.class)
    public ResponseEntity<?> handleRoomNotFound(RoomNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "Room not found"));
    }

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<?> handleUserNotFound(UserNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "User not found"));
    }

    @ExceptionHandler(UserAlreadyExistsException.class)
    public ResponseEntity<?> handleUserAlreadyExists(UserAlreadyExistsException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", e.getMessage()));
    }

    @ExceptionHandler(PlaylistNotFoundException.class)
    public ResponseEntity<?> handlePlaylistNotFound(PlaylistNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "Playlist not found"));
    }

    @ExceptionHandler(UserAlreadyInRoomException.class)
    public ResponseEntity<?> handleUserAlreadyInRoom(
            UserAlreadyInRoomException e) {

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", e.getMessage()));
    }

    @ExceptionHandler(UserNotInRoomException.class)
    public ResponseEntity<String> handleUserNotInRoomException(UserNotInRoomException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
    }

    @ExceptionHandler(SpotifyNotConnectedException.class)
    public ResponseEntity<Map<String, String>> handleNotConnected() {
        return spotifyError(HttpStatus.CONFLICT, "SPOTIFY_NOT_CONNECTED");
    }

    @ExceptionHandler(SpotifyReconnectionRequiredException.class)
    public ResponseEntity<Map<String, String>> handleReconnectionRequired() {
        return spotifyError(HttpStatus.CONFLICT, "SPOTIFY_RECONNECT_REQUIRED");
    }

    @ExceptionHandler(SpotifyUnavailableException.class)
    public ResponseEntity<Map<String, String>> handleSpotifyUnavailable() {
        return spotifyError(HttpStatus.BAD_GATEWAY, "SPOTIFY_UNAVAILABLE");
    }

    private ResponseEntity<Map<String, String>> spotifyError(
            HttpStatus status, String error) {

        return ResponseEntity.status(status)
            .cacheControl(CacheControl.noStore())
            .header("Referrer-Policy", "no-referrer")
            .body(Map.of("message", error));
    }
}

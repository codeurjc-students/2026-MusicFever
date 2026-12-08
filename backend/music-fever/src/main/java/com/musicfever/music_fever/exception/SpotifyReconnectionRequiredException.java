package com.musicfever.music_fever.exception;

public class SpotifyReconnectionRequiredException extends RuntimeException {
    public SpotifyReconnectionRequiredException() {
        super("Spotify reconnection required");
    }
}
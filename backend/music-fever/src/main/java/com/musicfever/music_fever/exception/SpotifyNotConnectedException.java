package com.musicfever.music_fever.exception;

public class SpotifyNotConnectedException extends RuntimeException {
    public SpotifyNotConnectedException() {
        super("Spotify account not connected");
    }
}
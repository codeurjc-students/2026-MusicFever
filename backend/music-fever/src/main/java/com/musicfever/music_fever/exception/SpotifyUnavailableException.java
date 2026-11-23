package com.musicfever.music_fever.exception;

public class SpotifyUnavailableException extends RuntimeException {
    public SpotifyUnavailableException() {
        super("Spotify is temporarily unavailable. Please try again later.");
    }
}

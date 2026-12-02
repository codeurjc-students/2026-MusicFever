package com.musicfever.music_fever.exception;

public class UserNotInRoomException extends RuntimeException {
    public UserNotInRoomException() {
        super("The user is not a participant of this room.");
    }
}
package com.musicfever.music_fever.exception;

import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.http.HttpStatus;

@ResponseStatus(HttpStatus.CONFLICT)
public class UserAlreadyInRoomException extends RuntimeException {
    public UserAlreadyInRoomException() {
        super("You are already in an active room");
    }
}

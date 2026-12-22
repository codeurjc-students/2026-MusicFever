package com.musicfever.music_fever.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class InboxMessageNotFoundException extends RuntimeException {
    public InboxMessageNotFoundException(){
        super("Message not found");
    }
}
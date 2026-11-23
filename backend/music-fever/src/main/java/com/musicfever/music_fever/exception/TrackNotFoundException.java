package com.musicfever.music_fever.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.CONFLICT)
public class TrackNotFoundException extends RuntimeException{
    public TrackNotFoundException(String message){
        super(message);
    }
}
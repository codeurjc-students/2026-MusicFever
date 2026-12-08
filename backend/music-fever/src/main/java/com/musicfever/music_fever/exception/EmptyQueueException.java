package com.musicfever.music_fever.exception;

public class EmptyQueueException extends RuntimeException{
    public EmptyQueueException(String message){
        super(message);
    }
}
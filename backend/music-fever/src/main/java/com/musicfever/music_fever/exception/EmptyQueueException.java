package com.musicfever.music_fever.exception;

public class EmptyQueueException extends RuntimeException{
    public EmptyQueueException(){
        super("Queue is empty");
    }
}
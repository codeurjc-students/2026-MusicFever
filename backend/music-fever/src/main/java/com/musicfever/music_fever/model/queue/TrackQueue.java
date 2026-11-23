package com.musicfever.music_fever.model.queue;

import com.musicfever.music_fever.exception.EmptyQueueException;
import com.musicfever.music_fever.model.Track;
import jakarta.persistence.Entity;

import java.util.ArrayList;
import java.util.List;

@Entity
public class TrackQueue {
    private List<Long> queue;

    public TrackQueue(){
        this.queue = new ArrayList<>();
    }

    public void enqueue(Long id){
        this.queue.addLast(id);
    }

    public void enqueue(Track track){
        if (track != null){
            this.queue.addLast(track.getId());
        }
    }

    public void addFirst(Long id){
        this.queue.addFirst(id);
    }

    public Long dequeue(){
        if (this.queue.isEmpty()){
            throw new EmptyQueueException();
        }
        return this.queue.removeFirst();
    }

    public boolean isEmpty(){
        return this.queue.isEmpty();
    }

    public Long front(){
        if(! this.queue.isEmpty()){
            return this.queue.getFirst();
        }
        return null;
    }

    public List<Long> getQueue(){
        return this.queue;
    }
}
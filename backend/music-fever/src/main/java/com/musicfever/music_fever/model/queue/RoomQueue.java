package com.musicfever.music_fever.model.queue;

import com.musicfever.music_fever.model.Playlist;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity 
public class RoomQueue {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    
    public RoomQueue(){}
    
    public RoomQueue(Playlist defaultPlaylist) {
        //TODO Auto-generated constructor stub
    }

}

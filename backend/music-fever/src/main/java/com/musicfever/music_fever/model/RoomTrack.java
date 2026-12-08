package com.musicfever.music_fever.model;

import java.time.LocalDateTime;

import com.musicfever.music_fever.enums.RoomTrackState;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter 
@Setter 
public class RoomTrack {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    private RoomUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Track track;

    @ManyToOne(fetch = FetchType.LAZY)
    private Room room;

    @Enumerated(EnumType.STRING)
    private RoomTrackState state;

    private LocalDateTime addedAt;
    private LocalDateTime playedAt;

    public RoomTrack(){}

    public RoomTrack(RoomUser user, Track track){
        this.room = user.getRoom();
        this.track = track;
        this.user = user;
        this.state = RoomTrackState.NOT_PLAYED;
    }

    public RoomTrack(Track track){
        this.room = null;
        this.track = track;
        this.user = null;
        this.state = RoomTrackState.NOT_PLAYED;
    }
}

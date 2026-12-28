package com.musicfever.music_fever.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.musicfever.music_fever.enums.RoomState;
import com.musicfever.music_fever.model.queue.RoomQueue;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity 
@Getter 
@Setter 
public class Room {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(nullable = false, unique = true, length = 6)
    private String code;

    @Enumerated(EnumType.STRING)
    private RoomState state;
    
    private LocalDateTime createdAt;
    private LocalDateTime closedAt;

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    private RoomQueue queue;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private UserEntity host;

    @OneToMany(mappedBy = "room", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RoomUser> participants = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(nullable = true)
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Playlist defaultPlaylist;

    public Room(){}

    public Room(UserEntity host, Playlist defaultPlaylist){
        this.host = host;
        this.state = RoomState.ACTIVE;
        this.defaultPlaylist = defaultPlaylist;
        this.createdAt = LocalDateTime.now();
        this.queue = new RoomQueue(defaultPlaylist);
    }
}

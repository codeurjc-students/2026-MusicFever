package com.musicfever.music_fever.model;

import java.time.LocalDateTime;

import com.musicfever.music_fever.enums.RoomUserRole;
import com.musicfever.music_fever.enums.RoomUserType;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter 
@Setter 
public class RoomUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    private UserEntity user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Room room;

    private String username;

    @Enumerated(EnumType.STRING)
    private RoomUserType type;

    @Enumerated(EnumType.STRING)
    private RoomUserRole role;

    private LocalDateTime joinedAt;
    private LocalDateTime leftAt;

    private boolean connected;

    @Column(unique = true)
    private String guestToken;

    public RoomUser(UserEntity user){
        this.user = user;
        this.username = user.getUsername();
        this.type = RoomUserType.REGISTERED;
        this.joinedAt = LocalDateTime.now();
        this.connected = true;
    }

    public RoomUser(){
        this.joinedAt = LocalDateTime.now();
        this.username = ".anon" + this.joinedAt.toString();
        this.type = RoomUserType.INVITED;
        this.connected = true;
    }
}

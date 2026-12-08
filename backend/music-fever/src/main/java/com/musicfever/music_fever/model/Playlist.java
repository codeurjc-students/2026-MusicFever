package com.musicfever.music_fever.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

import java.time.LocalDate;

@Entity
@Getter
@Setter
public class Playlist {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    private String name;
    private String description;
    private LocalDate creationDate;
    private int size;

    @Column(columnDefinition = "text")
    private String image;

    @ManyToMany
    private List<Track> tracks;

    @ManyToOne
    private UserEntity user;

    public Playlist(){}

    public void setTracks(List<Track> tracks){
        this.tracks = tracks;
        this.size = tracks.size();
    }

    public void addTrack(Track track){
        this.tracks.add(track);
        this.size++;
    }
}
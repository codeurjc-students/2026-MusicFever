package com.musicfever.music_fever.model;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToMany;
import lombok.Getter;
import lombok.Setter;

@Entity 
@Setter 
@Getter 
public class Artist {
    @Id 
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(unique = true)
    private String spotifyId;
    
    private String spotifyHref;
    private String name;

    private long listeners;

    @Column(columnDefinition = "text")
    private String smallImage;

    @Column(columnDefinition = "text")
    private String bigImage;

    private boolean loaded = false; // if all albums have been loaded

    @ManyToMany(mappedBy = "artists")
    private List<Album> albums = new ArrayList<>();

    @ManyToMany
    private List<Track> topTracks = new ArrayList<>();

    private Set<String> genres = new HashSet<>();

    public Artist(){}
}
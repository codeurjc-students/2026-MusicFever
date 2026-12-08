package com.musicfever.music_fever.model;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import com.musicfever.music_fever.utils.FormatUtils;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OneToMany;
import lombok.Getter;
import lombok.Setter;

@Entity 
@Setter 
@Getter 
public class Album {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    
    private String iTunesId;
    private String name;
    private String genre;
    private LocalDate releaseDate;
    private boolean explicit;

    @Column(unique = true)
    private String spotifyId;
    
    private String spotifyHref;
    private String albumType;
    private int totalTracks;

    @Column(columnDefinition = "text")
    private String smallImage;

    @Column(columnDefinition = "text")
    private String bigImage;

    private boolean loaded = false; // if all tracks have been loaded

    @OneToMany(mappedBy = "album")
    private List<Track> tracks = new ArrayList<>();

    @ManyToMany
    @JoinTable(
        name = "album_artist",
        joinColumns = @JoinColumn(name = "album_id"),
        inverseJoinColumns = @JoinColumn(name = "artist_id")
    )
    private List<Artist> artists = new ArrayList<>();

    public Album(){}

    public String getFormatReleaseDate(){
        return FormatUtils.formatDate(this.releaseDate);
    }
}

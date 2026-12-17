package com.musicfever.music_fever.model;

import com.musicfever.music_fever.enums.TrackStatus;
import com.musicfever.music_fever.utils.FormatUtils;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.Setter;

@Entity 
@Setter 
@Getter 
public class Track {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(unique = true)
    private String spotifyId;
    
    private String iTunesId;
    private String spotifyHref;
    private String name;
    private String genre;
    private int number;
    private int duration;
    private boolean explicit;
    private int discNumber;
    private int totalDiscCount;

    @Enumerated(EnumType.STRING)
    private TrackStatus status;

    @ManyToOne
    private Album album;

    public Track(){
        this.status = TrackStatus.AVAILABLE;
    }

    public String getFormatDuration(){
        return FormatUtils.formatDuration(this.duration);
    }
}

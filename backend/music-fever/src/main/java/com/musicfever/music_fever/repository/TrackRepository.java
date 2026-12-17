package com.musicfever.music_fever.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.musicfever.music_fever.enums.TrackStatus;
import com.musicfever.music_fever.model.Track;

public interface TrackRepository extends JpaRepository<Track, Long>{
    public List<Track> findByNameContainingIgnoreCaseAndStatus(String search, TrackStatus status);
    public Optional<Track> findBySpotifyId(String id);

    @Query("""
        SELECT t FROM Artist a
        JOIN a.topTracks t
        WHERE a.id = :artistId AND t.status = :status
    """)
    Page<Track> findTopTracksByArtistAndStatus(@Param("artistId") Long id, TrackStatus status, Pageable pageable);

    Page<Track> findByAlbumIdAndStatusOrderByDiscNumberAscNumberAsc(Long albumId, TrackStatus status, Pageable pageable);

    int countByStatus(TrackStatus status);

    Page<Track> findByNameContainingIgnoreCase(String search, Pageable pageable);

    public Page<Track> findByNameContainingIgnoreCaseAndStatus(String search, TrackStatus status, Pageable pageable);

    public Page<Track> findByStatus(TrackStatus status, Pageable pageable);
}

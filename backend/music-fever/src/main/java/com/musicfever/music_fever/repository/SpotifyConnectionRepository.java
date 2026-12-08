package com.musicfever.music_fever.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.musicfever.music_fever.model.SpotifyConnection;

public interface SpotifyConnectionRepository extends JpaRepository<SpotifyConnection, Long> {
    Optional<SpotifyConnection> findByUser_Id(long userId);

    boolean existsByUser_Id(long userId);
    
    void deleteByUser_Id(long userId);
}

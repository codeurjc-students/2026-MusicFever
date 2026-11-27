package com.musicfever.music_fever.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.musicfever.music_fever.model.Playlist;

public interface PlaylistRepository extends JpaRepository<Playlist, Long>{
    public Page<Playlist> findByUser_UsernameOrderByCreationDateDesc(String username, Pageable pageable);
    public Page<Playlist> findByUser_RolesContainingOrderByCreationDateDesc(String role, Pageable pageable);
    public Optional<Playlist> findByIdAndUser_Username(Long id, String username);
}

package com.musicfever.music_fever.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.musicfever.music_fever.model.Playlist;

public interface PlaylistRepository extends JpaRepository<Playlist, Long>{
    public Page<Playlist> findByUser_UsernameOrderByCreationDateDesc(String username, Pageable pageable);
    public Page<Playlist> findByUser_RolesContainingOrderByCreationDateDesc(String role, Pageable pageable);
    public Optional<Playlist> findByIdAndUser_Username(Long id, String username);

    @Query("""
        SELECT p FROM Playlist p
        WHERE p.id = :id
        AND (p.user.username = :username OR 'ADMIN' MEMBER OF p.user.roles)
    """)
    Optional<Playlist> findByIdAndOwnerOrAdmin(
        @Param("id") Long id,
        @Param("username") String username
    );
}

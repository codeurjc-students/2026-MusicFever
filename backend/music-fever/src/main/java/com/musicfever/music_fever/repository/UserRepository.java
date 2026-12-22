package com.musicfever.music_fever.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.musicfever.music_fever.model.UserEntity;

public interface UserRepository extends JpaRepository<UserEntity, Long> {
    public Optional<UserEntity> findByUsername(String username);
    public Optional<UserEntity> findByEmail(String email);
    public int countByRolesContaining(String role);
    public Page<UserEntity> findByRolesContaining(String role, Pageable pageable);
    public Page<UserEntity> findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(String search, String search2, Pageable pageable);
    public Page<UserEntity> findByUsernameContainingIgnoreCaseAndRolesContainingOrEmailContainingIgnoreCaseAndRolesContaining(
            String search, String role, String search2, String role2, Pageable pageable);
}

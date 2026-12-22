package com.musicfever.music_fever.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.musicfever.music_fever.enums.RoomState;
import com.musicfever.music_fever.model.Room;

public interface RoomRepository extends JpaRepository<Room, Long> {
    boolean existsByCodeIgnoringCase(String code);
    Optional<Room> findByCodeIgnoringCaseAndState(String code, RoomState state);
    boolean existsByIdAndParticipants_UsernameIgnoreCaseAndParticipants_ConnectedIsTrue(Long id, String username);
    boolean existsByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndClosedAtIsNull(String guestToken);
    Optional<Room> findByParticipants_GuestTokenAndClosedAtIsNull(String guestToken);
    Optional<Room> findByParticipants_GuestTokenAndState(String guestToken, RoomState state);
    boolean existsByCodeAndParticipants_Username(String code, String username);
    boolean existsByCodeAndParticipants_GuestToken(String code, String guestToken);
    Optional<Room> findByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndState(String guestToken, RoomState state);
    List<Room> findByParticipants_UsernameOrderByCreatedAt(String username);
    int countByState(RoomState state);
}

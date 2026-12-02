package com.musicfever.music_fever.service;

import java.security.SecureRandom;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.musicfever.music_fever.dto.room.RoomDTO;
import com.musicfever.music_fever.enums.RoomState;
import com.musicfever.music_fever.enums.RoomUserRole;
import com.musicfever.music_fever.exception.RoomNotFoundException;
import com.musicfever.music_fever.exception.UserAlreadyExistsException;
import com.musicfever.music_fever.exception.UserAlreadyInRoomException;
import com.musicfever.music_fever.exception.UserNotInRoomException;
import com.musicfever.music_fever.mapper.model.RoomMapper;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.Room;
import com.musicfever.music_fever.model.RoomUser;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.RoomRepository;

import jakarta.transaction.Transactional;

@Service 
public class RoomService {
    private final RoomRepository repository;
    private final RoomMapper mapper;
    private final UserService userService;
    private final PlaylistService playlistService;

    private static final String CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final int CODE_LENGTH = 6;
    private static final SecureRandom RANDOM = new SecureRandom();

    public RoomService(RoomRepository roomRepository, RoomMapper mapper, UserService userService, PlaylistService playlistService){
        this.repository = roomRepository;
        this.mapper = mapper;
        this.userService = userService;
        this.playlistService = playlistService;
    }

    private String generateRoomCode() {
        String code;
        do {
            StringBuilder builder = new StringBuilder(CODE_LENGTH);

            for (int i = 0; i < CODE_LENGTH; i++) {
                builder.append(CHARACTERS.charAt(
                        RANDOM.nextInt(CHARACTERS.length())));
            }

            code = builder.toString();

        } while (this.repository.existsByCodeIgnoringCase(code));

        return code;
    }

    private Room findActiveRoomByCode(String code){
        Optional<Room> op = this.repository.findByCodeIgnoringCaseAndState(code, RoomState.ACTIVE);

        if (op.isEmpty()){
            throw new RoomNotFoundException();
        }

        return op.get();
    }

    private void addUserToRoom(Room room, RoomUser newUser) {
        newUser.setRoom(room);
        room.getParticipants().add(newUser);
    }

    @Transactional 
    public void joinRoomAsRegistered(String code, String username) {
        UserEntity user = this.userService.getActiveUserByUsername(username);
        if (user.getActiveRoom() != null){
            throw new UserAlreadyInRoomException();
        }
        Room room = this.findActiveRoomByCode(code);

        RoomUser newUser = new RoomUser(user);
        addUserToRoom(room, newUser);
        user.setActiveRoom(room);
    }

    @Transactional 
    public String joinRoomAsGuest(String code, String username, String guestToken) {
        if (guestToken != null &&
                this.repository.existsByParticipants_GuestTokenAndClosedAtIsNull(guestToken)) {
            throw new UserAlreadyInRoomException();
        }

        Room room = this.findActiveRoomByCode(code);
        if (username != null && !username.isBlank() &&
            this.repository.existsByIdAndParticipants_UsernameIgnoreCase(room.getId(), username)) {
                throw new UserAlreadyExistsException("This username already exists in the room");
        }

        RoomUser newUser = new RoomUser();
        if (username != null && !username.isBlank()){
            newUser.setUsername(username);
        }

        String token = UUID.randomUUID().toString();
        newUser.setGuestToken(token);
        
        addUserToRoom(room, newUser);

        return token;
    }

    @Transactional 
    public RoomDTO createRoom(String username, Long playlistId) {
        UserEntity user = this.userService.getActiveUserByUsername(username);
        if (user.getActiveRoom() != null) {
            throw new UserAlreadyInRoomException();
        }

        Playlist playlist = this.playlistService.getPlaylistIfAuthorized(playlistId, username);

        Room room = new Room(user, playlist);
        room.setCode(this.generateRoomCode());
        room = this.repository.save(room);
        
        RoomUser newUser = new RoomUser(user);
        addUserToRoom(room, newUser);
        user.setActiveRoom(room);
        return this.mapper.toDTO(room, RoomUserRole.HOST, room.getHost().getUsername(), 0);
    }

    @Transactional
    public Optional<String> getActiveRoom(String username, String guestToken) {
        if (username != null) {
            UserEntity user = this.userService.getActiveUserByUsername(username);

            return Optional.ofNullable(user.getActiveRoom())
                    .filter(room -> room.getState() == RoomState.ACTIVE)
                    .map(Room::getCode);
        }

        if (guestToken != null) {
            return this.repository
                    .findByParticipants_GuestTokenAndState(guestToken, RoomState.ACTIVE)
                    .map(Room::getCode);
        }

        return Optional.empty();
    }

    public RoomDTO getRoomForUser(String name, String guestToken, String code) {
        boolean isParticipant;
        RoomUserRole role = RoomUserRole.PARTICIPANT;

        System.out.println("Username: " + name);
        System.out.println("Guest token received: " + (guestToken != null));

        if (name != null) {
            // Auth User -> check if username is on the participants list
            isParticipant = this.repository.existsByCodeAndParticipants_Username(code, name);

        } else if (guestToken != null) {
            // Guest User -> check if guestToken is on the participants list
            isParticipant = this.repository.existsByCodeAndParticipants_GuestToken(code, guestToken);

        } else {
            throw new UserNotInRoomException();
        }

        if (!isParticipant) {
            throw new UserNotInRoomException();
        }

        Room room = this.findActiveRoomByCode(code);
        if (room.getHost().getUsername().equals(name)){
            role = RoomUserRole.HOST;
        }

        return this.mapper.toDTO(room, role, room.getHost().getUsername(), room.getParticipants().size() - 1);
    }

    
}

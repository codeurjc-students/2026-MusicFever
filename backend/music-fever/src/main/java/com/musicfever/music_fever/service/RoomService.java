package com.musicfever.music_fever.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;

import com.musicfever.music_fever.dto.room.RoomDTO;
import com.musicfever.music_fever.dto.room.RoomTrackDTO;
import com.musicfever.music_fever.dto.room.RoomUserDTO;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.enums.RoomState;
import com.musicfever.music_fever.enums.RoomUserRole;
import com.musicfever.music_fever.exception.RoomNotFoundException;
import com.musicfever.music_fever.exception.UserAlreadyExistsException;
import com.musicfever.music_fever.exception.UserAlreadyInRoomException;
import com.musicfever.music_fever.exception.UserNotInRoomException;
import com.musicfever.music_fever.mapper.model.RoomMapper;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.Room;
import com.musicfever.music_fever.model.RoomTrack;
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
    private final TrackService trackService;

    private static final String CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final int CODE_LENGTH = 6;
    private static final SecureRandom RANDOM = new SecureRandom();

    public RoomService(RoomRepository roomRepository, RoomMapper mapper, UserService userService, 
        PlaylistService playlistService, TrackService trackService){
        this.repository = roomRepository;
        this.mapper = mapper;
        this.userService = userService;
        this.playlistService = playlistService;
        this.trackService = trackService;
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

    private Room getActiveRoomFromId(long id) {
        Room room = this.getRoomFromId(id);

        if (room.getState() != RoomState.ACTIVE) {
            throw new RoomNotFoundException();
        }

        return room;
    }

    private RoomUser getConnectedRoomUser(String username, String guestToken, Room room) {
        RoomUser user = this.getRoomUser(username, guestToken, room);

        if (!user.isConnected()) {
            throw new UserNotInRoomException();
        }

        return user;
    }

    private void addUserToRoom(Room room, RoomUser newUser) {
        newUser.setRoom(room);
        newUser.setConnected(true);
        room.getParticipants().add(newUser);
    }

    private RoomUser getRoomUser(String username, String guestToken, Room room) {
        for (RoomUser participant : room.getParticipants()) {
            if (username != null) {
                if (participant.getUser() != null &&
                    username.equals(participant.getUser().getUsername())) {
                    return participant;
                }
            } else if (guestToken != null) {
                if (participant.getUser() == null &&
                    guestToken.equals(participant.getGuestToken())) {
                    return participant;
                }
            }
        }

        throw new UserNotInRoomException();
    }

    private Room getRoomFromId(long id){
        Optional<Room> op = this.repository.findById(id);
        if(op.isEmpty()){
            throw new RoomNotFoundException();
        }
        return op.get();
    }

    private void checkIfUserIsHost(Room room, RoomUser user){
        if (!user.getUsername().equals(room.getHost().getUsername()) || user.getRole() == RoomUserRole.PARTICIPANT){
            throw new AccessDeniedException("Only the room host can perform this action");
        }
    }

    @Transactional 
    public void joinRoomAsRegistered(String code, String username) {
        UserEntity user = this.userService.getActiveUserByUsername(username);
        if (user.getActiveRoom() != null){
            throw new UserAlreadyInRoomException();
        }
        Room room = this.findActiveRoomByCode(code);

        RoomUser newUser;
        try{
            newUser = this.getRoomUser(username, null, room);
            newUser.setConnected(true);
            newUser.setLeftAt(null);
        } catch(UserNotInRoomException e){
            newUser = new RoomUser(user);
            newUser.setRole(RoomUserRole.PARTICIPANT);
            addUserToRoom(room, newUser);
        }
        
        user.setActiveRoom(room);
    }

    @Transactional
    public String joinRoomAsGuest(String code, String username, String guestToken) {
        if (guestToken != null &&
            this.repository.existsByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndClosedAtIsNull(guestToken)) {
            throw new UserAlreadyInRoomException();
        }

        Room room = this.findActiveRoomByCode(code);

        RoomUser newUser;
        boolean isNewUser = false;

        try {
            newUser = this.getRoomUser(null, guestToken, room);
        } catch (UserNotInRoomException e) {
            newUser = new RoomUser();
            isNewUser = true;

            if (username != null && !username.isBlank()) {
                newUser.setUsername("_" + username);
            }
        }

        // Check if the final username is available
        if (this.repository.existsByIdAndParticipants_UsernameIgnoreCaseAndParticipants_ConnectedIsTrue(
                room.getId(), newUser.getUsername())) {
            throw new UserAlreadyExistsException("This username already exists in the room");
        }

        if (isNewUser) {
            newUser.setRole(RoomUserRole.PARTICIPANT);
            addUserToRoom(room, newUser);
        } else {
            newUser.setConnected(true);
            newUser.setLeftAt(null);
        }

        String token = UUID.randomUUID().toString();
        newUser.setGuestToken(token);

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

        RoomUser newUser = new RoomUser(user);
        newUser.setRole(RoomUserRole.HOST);
        addUserToRoom(room, newUser);

        room = this.repository.save(room);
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
                .findByParticipants_GuestTokenAndParticipants_ConnectedIsTrueAndState(
                    guestToken, RoomState.ACTIVE
                )
    .map(Room::getCode);
        }

        return Optional.empty();
    }

    @Transactional
    public RoomDTO getRoomForUser(String name, String guestToken, String code) {
        Room room = this.findActiveRoomByCode(code);
        RoomUser participant = this.getRoomUser(name, guestToken, room);

        if (!participant.isConnected()) {
            throw new UserNotInRoomException();
        }

        RoomUserRole role = RoomUserRole.PARTICIPANT;

        if (room.getHost().getUsername().equals(name)) {
            role = RoomUserRole.HOST;
        }

        int connectedParticipants = 0;

        for (RoomUser user : room.getParticipants()) {
            if (user.isConnected()) {
                connectedParticipants++;
            }
        }

        return this.mapper.toDTO(room, role, room.getHost().getUsername(), connectedParticipants - 1);
    }

    private void exitRoom(RoomUser user){
        if (user.isConnected()){
            user.setConnected(false);
            user.setLeftAt(LocalDateTime.now());
            if (user.getUser() != null){
                user.getUser().setActiveRoom(null);
            }
        }
    }

    @Transactional 
    public void leaveRoom(String username, String guestToken, String code) {
        Room room = this.findActiveRoomByCode(code);
        RoomUser user = this.getRoomUser(username, guestToken, room);

        if (user.isConnected()){
            if (room.getHost().getUsername().equals(user.getUsername())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The host must close the room");
            }

            this.exitRoom(user);
        } else {
            throw new UserNotInRoomException();
        }
    }

    @Transactional 
    public void closeRoom(String username, String guestToken, String code) {
        Room room = this.findActiveRoomByCode(code);
        RoomUser user = this.getRoomUser(username, guestToken, room);

        if (room.getHost().getUsername().equals(user.getUsername())){
            for(RoomUser participant: room.getParticipants()){
                this.exitRoom(participant);
            }
            room.setClosedAt(LocalDateTime.now());
            room.setState(RoomState.CLOSED);
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The participants must leave the room");
        }
    }

    @Transactional 
    public List<TrackDTO> getRoomQueue(String username, String guestToken, Long id) {
        Room room = this.getActiveRoomFromId(id);
        this.getConnectedRoomUser(username, guestToken, room); // if works, user exists
        List<Long> trackIds = new ArrayList<>();
        for (RoomTrack track: room.getQueue().getQueue()){
            trackIds.addLast(track.getTrack().getId());
        }
        return this.trackService.getTrackDTOsByIds(trackIds);
    }

    @Transactional 
    public void addTrackAsParticipant(String username, String guestToken, Long id, TrackDTO dto) {
        Room room = this.getActiveRoomFromId(id);
        RoomUser user = this.getConnectedRoomUser(username, guestToken, room);
        
        RoomTrack track = new RoomTrack(user, this.trackService.getTrackById(dto.id()));
        room.getQueue().addAsParticipant(track, user);
    }

    @Transactional 
    public void addTrackAsHost(String name, Long id, TrackDTO dto) {
        Room room = this.getActiveRoomFromId(id);
        RoomUser user = this.getConnectedRoomUser(name, null, room);
        checkIfUserIsHost(room, user);

        RoomTrack track = new RoomTrack(user, this.trackService.getTrackById(dto.id()));
        room.getQueue().addAsHost(track);
    }

    @Transactional 
    public TrackDisplayDTO getNextTrackFromQueue(String username, Long id) {
        Room room = this.getActiveRoomFromId(id);
        RoomUser user = this.getConnectedRoomUser(username, null, room);
        checkIfUserIsHost(room, user);

        RoomTrack track = room.getQueue().next();
        if (track == null) {
            return null;
        }

        return this.trackService.getTrackDTOById(track.getTrack().getId());
    }

    @Transactional 
    public TrackDisplayDTO getPreviousTrackFromQueue(String username, Long id) {
        Room room = this.getActiveRoomFromId(id);
        RoomUser user = this.getConnectedRoomUser(username, null, room);
        checkIfUserIsHost(room, user);

        RoomTrack track = room.getQueue().previous();
        if (track == null) {
            return null;
        }

        return this.trackService.getTrackDTOById(track.getTrack().getId());
    }

    @Transactional 
    public boolean queueHasNext(String name, Long id) {
        Room room = this.getActiveRoomFromId(id);
        RoomUser user = this.getConnectedRoomUser(name, null, room);
        checkIfUserIsHost(room, user);

        return room.getQueue().hasNext();
    }

    @Transactional 
    public boolean queueHasPrevious(String name, Long id) {
        Room room = this.getActiveRoomFromId(id);
        RoomUser user = this.getConnectedRoomUser(name, null, room);
        checkIfUserIsHost(room, user);

        return room.getQueue().hasPrevious();
    }

    @Transactional
    public TrackDisplayDTO getCurrentPlaying(String username, String guestToken, Long id) {
        Room room = this.getActiveRoomFromId(id);
        this.getConnectedRoomUser(username, guestToken, room);
        if (room.getQueue().getCurrentTrack() == null) {
            return null;
        }
        return this.trackService.getTrackDTOById(room.getQueue().getCurrentTrack().getTrack().getId());
    }

    @Transactional
    public List<RoomDTO> getUsersRooms(String name) {
        List<Room> rooms = this.repository.findByParticipants_UsernameOrderByCreatedAt(name);
        List<RoomDTO> dtos = new ArrayList<>();

        for (Room room: rooms){
            RoomUser user = this.getRoomUser(name, null, room);
            String hostName;
            if (user.getRole() == RoomUserRole.HOST){
                hostName = "You"; 
            } else {
                hostName = room.getHost().getUsername();
            }
            dtos.add(this.mapper.toDTO(room, user.getRole(), hostName, room.getParticipants().size() - 1));
        }
        return dtos;
    }

    @Transactional 
    public Page<RoomUserDTO> getRoomParticipants(String name, Long id, Pageable pageable) {
        Room room =  this.getRoomFromId(id);
        RoomUser user = getRoomUser(name, null, room);
        checkIfUserIsHost(room, user);
        
        List<RoomUserDTO> participants = this.mapper.usersToDTOs(room.getParticipants());
        int start = (int) Math.min(pageable.getOffset(), participants.size());
        int end = Math.min(start + pageable.getPageSize(), participants.size());

        return new PageImpl<>(participants.subList(start, end), pageable, participants.size());
    }

    @Transactional 
    public List<RoomTrackDTO> getRoomPlayedSongs(String name, Long id) {
        Room room =  this.getRoomFromId(id);
        getRoomUser(name, null, room);

        return this.mapper.tracksToDTOs(room.getQueue().getPlaybackHistory());
    }

    @Transactional
    public List<RoomTrackDTO> getUserAddedSongs(String name, Long id) {
        Room room = this.getRoomFromId(id);
        getRoomUser(name, null, room);

        List<RoomTrack> tracks = new ArrayList<>();

        for (RoomTrack track : room.getQueue().getPlaybackHistory()) {
            if (track.getUser() == null
                    || name.equals(track.getUser().getUsername())) {
                tracks.add(track);
            }
        }

        for (RoomTrack track : room.getQueue().getQueue()) {
            if (track.getUser() == null
                    || name.equals(track.getUser().getUsername())) {
                tracks.add(track);
            }
        }

        return this.mapper.tracksToDTOs(tracks);
    }

    public int getNumberOfActiveRooms() {
        return this.repository.countByState(RoomState.ACTIVE);
    }
}
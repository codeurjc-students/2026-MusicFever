package com.musicfever.music_fever.service;

import java.util.Optional;

import com.musicfever.music_fever.model.queue.TrackQueue;
import com.musicfever.music_fever.repository.TrackQueueRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.musicfever.music_fever.dto.user.ActiveUserDTO;
import com.musicfever.music_fever.dto.user.UserDTO;
import com.musicfever.music_fever.exception.UserAlreadyExistsException;
import com.musicfever.music_fever.exception.UserNotFoundException;
import com.musicfever.music_fever.mapper.model.UserMapper;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.UserRepository;
import com.musicfever.music_fever.security.jwt.LoginRequest;
import com.musicfever.music_fever.utils.FormatUtils;

@Service 
public class UserService {
    private final UserRepository repository;
    private final TrackQueueRepository queueRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper mapper;

    public UserService(UserRepository repository, TrackQueueRepository queueRepository,
                       UserMapper mapper, PasswordEncoder encoder){
        this.repository = repository;
        this.queueRepository = queueRepository;
        this.passwordEncoder = encoder;
        this.mapper = mapper;
    }

    public void saveUser(UserEntity user){
        this.repository.save(user);
    }

    public void saveNewUser(UserEntity user){
        TrackQueue queue = queueRepository.save(new TrackQueue());
        user.setUserQueue(queue);

        this.repository.save(user);
    }

    public Optional<UserEntity> findByUsername(String username) {
        return this.repository.findByUsername(username);
    }

    public LoginRequest resolveLoginIdentifier(LoginRequest request) throws UserNotFoundException{
        Optional<UserEntity> userOptional;
        if (request.getUsername() == null || request.getUsername().isEmpty()) {
            userOptional = this.repository.findByEmail(request.getEmail());
        } else {
            userOptional = this.repository.findByUsername(request.getUsername());
        }
        if (userOptional.isEmpty()){
            throw new UserNotFoundException("Invalid username or email");
        } else {
            request.setEmail(userOptional.get().getEmail());
            request.setUsername(userOptional.get().getUsername());
        }
        return request;
    }

    public void registerUser(LoginRequest request) throws UserAlreadyExistsException {
        // Search username unique
        if (this.repository.findByUsername(request.getUsername()).isPresent()) {
            throw new UserAlreadyExistsException("This username already exists");
        }

        // Search email unique
        if (this.repository.findByEmail(request.getEmail()).isPresent()) {
            throw new UserAlreadyExistsException("This email already exists");
        }

        this.saveNewUser(new UserEntity(request.getUsername(), passwordEncoder.encode(request.getPassword()), request.getEmail()));
    }

    public UserDTO updateProfile(String username, String email, String profilePicture) {
        Optional<UserEntity> op = this.findByUsername(username);
        if (op.isEmpty()){
            throw new UserNotFoundException();
        }

        UserEntity user = op.get();
        if(email != null){
            user.setEmail(email);
        }
        if(profilePicture != null){
            user.setProfilePicture(profilePicture);
        }

        user = this.repository.save(user);
        return this.userToUserDTO(user);
    }

    public UserEntity getActiveUserByUsername(String username) {
        Optional<UserEntity> op = this.findByUsername(username);
        if (op.isEmpty()){
            throw new UserNotFoundException();
        }
        return op.get();
    }

    public ActiveUserDTO getActiveUserDTOByUsername(String username) {
        UserEntity user = this.getActiveUserByUsername(username);
        ActiveUserDTO dto = this.mapper.toPrincipalDTO(user);
        return new ActiveUserDTO(dto.username(), dto.profilePicture(), user.getRoles().contains("ADMIN"));
    }

    public boolean checkIfActiveUserIsAdmin(String name) {
        UserEntity user = this.getActiveUserByUsername(name);
        return user.getRoles().contains("ADMIN");
    }

    public UserDTO findUserDTOByUsername(String username) {
        Optional<UserEntity> user = this.findByUsername(username);

        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }

        return this.userToUserDTO(user.get());
    }

    private UserDTO userToUserDTO(UserEntity user){
        UserDTO baseDTO = mapper.toDTO(user);
        UserDTO dto = new UserDTO(
            baseDTO.username(), baseDTO.email(), 
            FormatUtils.formatDate(user.getAccountCreatedDate()), 
            baseDTO.musicProvider(), baseDTO.profilePicture(), user.getRoles().contains("ADMIN")
        );
        return dto;
    }
}

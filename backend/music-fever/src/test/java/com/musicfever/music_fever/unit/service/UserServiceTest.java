package com.musicfever.music_fever.unit.service;

import com.musicfever.music_fever.dto.user.ActiveUserDTO;
import com.musicfever.music_fever.dto.user.UserDTO;
import com.musicfever.music_fever.exception.UserAlreadyExistsException;
import com.musicfever.music_fever.exception.UserNotFoundException;
import com.musicfever.music_fever.mapper.model.UserMapper;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.model.queue.TrackQueue;
import com.musicfever.music_fever.repository.TrackQueueRepository;
import com.musicfever.music_fever.repository.UserRepository;
import com.musicfever.music_fever.security.jwt.LoginRequest;
import com.musicfever.music_fever.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ActiveProfiles("unit")
public class UserServiceTest {
    UserService service;
    PasswordEncoder encoder;
    UserMapper mapper;
    TrackQueueRepository queueRepository;

    UserRepository repository;

    private static final int TEST_OBJECT = 3;
    UserEntity[] usersTest;
    LoginRequest[] requestsTest;

    @BeforeEach
    void setup() {
        // Given
        repository = mock(UserRepository.class);
        queueRepository = mock(TrackQueueRepository.class);
        encoder = mock(PasswordEncoder.class);
        mapper = Mappers.getMapper(UserMapper.class);
        this.service = new UserService(repository, queueRepository, mapper, encoder);

        usersTest = new UserEntity[TEST_OBJECT];
        requestsTest = new LoginRequest[TEST_OBJECT];

        for (int i = 0; i < TEST_OBJECT; i++) {
            usersTest[i] = new UserEntity("Test" + (i + 1), "pass" + (i + 1), "Test" + (i + 1) + "@gmail.com");
            requestsTest[i] = new LoginRequest("Test" + (i + 1) + "@gmail.com", "Test" + (i + 1), "pass" + (i + 1));
        }
    }

    @Test
    @DisplayName("Save and find users successfully")
    void saveAndFindUsers_successfully() {
        // When
        when(repository.findByUsername(any(String.class)))
                .thenReturn(Optional.of(usersTest[0]))
                .thenReturn(Optional.of(usersTest[1]))
                .thenReturn(Optional.of(usersTest[2]));

        // Then
        this.service.saveUser(usersTest[0]);
        this.service.saveUser(usersTest[1]);
        this.service.saveUser(usersTest[2]);

        verify(this.repository, times(3)).save(any(UserEntity.class));

        for (int i = 0; i < 3; i++) {
            Optional<UserEntity> opUser = this.service.findByUsername("Test" + (i + 1));
            assertTrue(opUser.isPresent());
            assertEquals(usersTest[i], opUser.get());
        }
    }

    @Test
    @DisplayName("Save a new user with its own track queue")
    void saveNewUser_successfully() {
        // Given
        TrackQueue queue = new TrackQueue();

        // When
        when(queueRepository.save(any(TrackQueue.class))).thenReturn(queue);

        this.service.saveNewUser(usersTest[0]);

        // Then
        assertEquals(queue, usersTest[0].getUserQueue());

        verify(queueRepository, times(1)).save(any(TrackQueue.class));
        verify(repository, times(1)).save(usersTest[0]);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({
            "Email not found, empty, failedtest@gmail.com, true, -1",
            "Username not found, Test2, Test2@gmail.com, true, 1",
            "Login with email,,Test1@gmail.com, false, 0",
            "Login with username, Test3, Test3@gmail.com, false, 2"
    })
    @DisplayName("Verifies an user that wants to login")
    void verifyUserLogin_checkIfUserExists(String testName, String username, String email, boolean fails, int i) {
        // Given
        LoginRequest request = new LoginRequest(email, username, "pass" + (i + 1));
        if (username != null && username.equals("empty")) {
            request.setUsername("");
        }

        // When
        when(this.repository.findByUsername("Test3")).thenReturn(Optional.of(usersTest[2]));
        when(this.repository.findByEmail("Test1@gmail.com")).thenReturn(Optional.of(usersTest[0]));
        when(this.repository.findByEmail("failedtest@gmail.com")).thenReturn(Optional.empty());
        when(this.repository.findByUsername("Test2")).thenReturn(Optional.empty());

        // Then
        if (fails) {
            assertThrows(UserNotFoundException.class, () -> {
                this.service.resolveLoginIdentifier(request);
            });
        } else {
            LoginRequest realRequest = this.service.resolveLoginIdentifier(request);
            assertEquals(requestsTest[i].getUsername(), realRequest.getUsername());
            assertEquals(requestsTest[i].getEmail(), realRequest.getEmail());
            assertEquals(requestsTest[i].getPassword(), realRequest.getPassword());
        }
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({
            "Username found, Test3, failedtest@gmail.com, true, 3",
            "Email found, Test4, Test2@gmail.com, true, 1",
            "Register successfully, Test1, Test1@gmail.com, false, 0"
    })
    @DisplayName("Verifies a user that wants to register")
    void verifyUserRegistration_checkIfUserDoesNotExists(
            String testName, String username, String email, boolean fails, int i) {

        // Given
        LoginRequest request = new LoginRequest(email, username, "pass" + (i + 1));
        TrackQueue queue = new TrackQueue();

        // When
        when(repository.findByUsername("Test3")).thenReturn(Optional.of(usersTest[2]));
        when(repository.findByEmail("Test1@gmail.com")).thenReturn(Optional.empty());
        when(repository.findByUsername("Test1")).thenReturn(Optional.empty());
        when(repository.findByEmail("Test2@gmail.com")).thenReturn(Optional.of(usersTest[1]));
        when(repository.findByUsername("Test4")).thenReturn(Optional.empty());
        when(encoder.encode("pass1")).thenReturn("string");
        when(queueRepository.save(any(TrackQueue.class))).thenReturn(queue);

        // Then
        if (fails) {
            assertThrows(UserAlreadyExistsException.class, () -> {
                this.service.registerUser(request);
            });

            verify(queueRepository, never()).save(any(TrackQueue.class));
            verify(repository, never()).save(any(UserEntity.class));
        } else {
            this.service.registerUser(request);

            verify(repository, times(1)).findByUsername(username);
            verify(repository, times(1)).findByEmail(email);
            verify(encoder, times(1)).encode(request.getPassword());
            verify(queueRepository, times(1)).save(any(TrackQueue.class));

            ArgumentCaptor<UserEntity> captor = ArgumentCaptor.forClass(UserEntity.class);
            verify(repository, times(1)).save(captor.capture());

            UserEntity user = captor.getValue();

            assertEquals(username, user.getUsername());
            assertEquals(email, user.getEmail());
            assertEquals("string", user.getPassword());
            assertEquals(queue, user.getUserQueue());
        }
    }

    public static Stream<Arguments> setInputs() {
        return Stream.of(
                Arguments.of("Test1", "newEmail@gmail.com\"", null, 0),
                Arguments.of("Test1", null, "url/image.jpeg", 0),
                Arguments.of("Test2", null, null, 1),
                Arguments.of("Test3", "newEmail@gmail.com", "url/image.jpeg", 2));
    }

    @ParameterizedTest
    @MethodSource("setInputs")
    @DisplayName("Updates a user profile given the updated data")
    void verifyProfileUpdate(String username, String email, String profilePicture, int index) {
        // When
        for (int i = 0; i < TEST_OBJECT; i++) {
            when(repository.findByUsername(this.usersTest[i].getUsername()))
                    .thenReturn(Optional.of(this.usersTest[i]));
        }

        String emailUpdate = email == null ? this.usersTest[index].getEmail() : email;

        String newImage = profilePicture;
        String pictureUpdate = profilePicture == null
                ? this.usersTest[index].getProfilePicture()
                : newImage;

        UserEntity expectedResult = new UserEntity();
        expectedResult.setUsername(username);
        expectedResult.setEmail(emailUpdate);
        expectedResult.setProfilePicture(pictureUpdate);
        when(repository.save(this.usersTest[index])).thenReturn(expectedResult);

        UserDTO result = this.service.updateProfile(username, email, profilePicture);

        // Then
        if (email == null) {
            assertEquals(this.usersTest[index].getEmail(), result.email());
        } else {
            assertEquals(email, result.email());
        }

        if (profilePicture == null) {
            assertEquals(this.usersTest[index].getProfilePicture(), result.profilePicture());
        } else {
            assertEquals(pictureUpdate, result.profilePicture());
        }

        verify(this.repository, times(1)).findByUsername(anyString());
        verify(this.repository, times(1)).save(any());
    }

    @Test
    @DisplayName("Throws exception when trying to update an inexisting profile")
    void verifyProfileUpdate_throwsExceptionWhenUserNotFound() {
        // When
        when(repository.findByUsername(anyString())).thenReturn(Optional.empty());

        // Then
        assertThrows(UserNotFoundException.class, () -> {
            this.service.updateProfile("Test4", "newEmail@gmail.com", null);
        });

    }

    @Test
    @DisplayName("Get an active user by username")
    void getActiveUserByUsername_successfully() {
        // Given
        when(repository.findByUsername("Test1"))
                .thenReturn(Optional.of(usersTest[0]));

        // When
        UserEntity result = this.service.getActiveUserByUsername("Test1");

        // Then
        assertEquals(usersTest[0], result);
        verify(repository, times(1)).findByUsername("Test1");
    }

    @Test
    @DisplayName("Throw an exception when the active user does not exist")
    void getActiveUserByUsername_userNotFound() {
        // Given
        when(repository.findByUsername("Unknown"))
                .thenReturn(Optional.empty());

        // When / Then
        assertThrows(UserNotFoundException.class, () -> {
            this.service.getActiveUserByUsername("Unknown");
        });
    }

    @ParameterizedTest
    @CsvSource({
            "0, false",
            "1, true"
    })
    @DisplayName("Get the active user's DTO with the correct administrator status")
    void getActiveUserDTOByUsername_successfully(int index, boolean isAdmin) {
        // Given
        UserEntity user = usersTest[index];

        if (isAdmin) {
            user.setRoles(List.of("USER", "ADMIN"));
        } else {
            user.setRoles(List.of("USER"));
        }

        user.setProfilePicture("url/image.jpeg");

        when(repository.findByUsername(user.getUsername())).thenReturn(Optional.of(user));

        // When
        ActiveUserDTO result = this.service.getActiveUserDTOByUsername(user.getUsername());

        // Then
        assertEquals(user.getUsername(), result.username());
        assertEquals(user.getProfilePicture(), result.profilePicture());
        assertEquals(user.getEmail(), result.email());
        assertEquals(isAdmin, result.isAdmin());

        verify(repository, times(1)).findByUsername(user.getUsername());
    }

    @ParameterizedTest
    @CsvSource({
            "0, false",
            "1, true"
    })
    @DisplayName("Check whether the active user has administrator permissions")
    void checkIfActiveUserIsAdmin_successfully(int index, boolean isAdmin) {
        // Given
        UserEntity user = usersTest[index];

        user.setRoles(isAdmin
                ? java.util.List.of("USER", "ADMIN")
                : java.util.List.of("USER"));

        when(repository.findByUsername(user.getUsername()))
                .thenReturn(Optional.of(user));

        // When
        boolean result = this.service.checkIfActiveUserIsAdmin(user.getUsername());

        // Then
        assertEquals(isAdmin, result);
        verify(repository, times(1)).findByUsername(user.getUsername());
    }

    @ParameterizedTest
    @CsvSource({
            "dto",
            "admin"
    })
    @DisplayName("Throw an exception when requesting information from a nonexistent user")
    void activeUserOperations_userNotFound(String operation) {
        // Given
        when(repository.findByUsername("Unknown"))
                .thenReturn(Optional.empty());

        // When / Then
        assertThrows(UserNotFoundException.class, () -> {
            switch (operation) {
                case "dto" ->
                    this.service.getActiveUserDTOByUsername("Unknown");

                case "admin" ->
                    this.service.checkIfActiveUserIsAdmin("Unknown");
            }
        });
    }

    @Test
    @DisplayName("Find a user DTO by username")
    void findUserDTOByUsername_successfully() {
        // Given
        when(repository.findByUsername("Test1"))
                .thenReturn(Optional.of(usersTest[0]));

        // When
        UserDTO result = this.service.findUserDTOByUsername("Test1");

        // Then
        assertEquals(usersTest[0].getUsername(), result.username());
        assertEquals(usersTest[0].getEmail(), result.email());

        verify(repository, times(1)).findByUsername("Test1");
    }

    @Test
    @DisplayName("Throw an exception when the requested user does not exist")
    void findUserDTOByUsername_userNotFound() {
        // Given
        when(repository.findByUsername("Unknown"))
                .thenReturn(Optional.empty());

        // When / Then
        assertThrows(UserNotFoundException.class, () -> {
            this.service.findUserDTOByUsername("Unknown");
        });
    }

    @Test
    @DisplayName("Get the total number of registered users")
    void getNumberOfUsers_successfully() {
        // Given
        when(repository.count()).thenReturn(3L);

        // When
        int result = this.service.getNumberOfUsers();

        // Then
        assertEquals(3, result);
        verify(repository, times(1)).count();
    }

    @Test
    @DisplayName("Get the total number of administrators")
    void getNumberOfAdmins_successfully() {
        // Given
        when(repository.countByRolesContaining("ADMIN"))
                .thenReturn(2);

        // When
        int result = this.service.getNumberOfAdmins();

        // Then
        assertEquals(2, result);
        verify(repository, times(1)).countByRolesContaining("ADMIN");
    }

    @ParameterizedTest
    @CsvSource({
            "ALL",
            "ADMIN",
            "USER"
    })
    @DisplayName("Get a paginated list of users filtered by role")
    void getUsersPage_successfully(String role) {
        // Given
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(0, 10);

        String selectedRole = role.equals("ALL") ? null : role;

        org.springframework.data.domain.Page<UserEntity> page = new org.springframework.data.domain.PageImpl<>(
                java.util.List.of(usersTest),
                pageable,
                TEST_OBJECT);

        if (selectedRole == null) {
            when(repository.findAll(pageable)).thenReturn(page);
        } else {
            when(repository.findByRolesContaining(selectedRole, pageable))
                    .thenReturn(page);
        }

        // When
        org.springframework.data.domain.Page<com.musicfever.music_fever.dto.user.AdminUserDTO> result = this.service
                .getUsersPage(selectedRole, pageable);

        // Then
        assertEquals(TEST_OBJECT, result.getTotalElements());
        assertEquals(TEST_OBJECT, result.getContent().size());

        if (selectedRole == null) {
            verify(repository, times(1)).findAll(pageable);
        } else {
            verify(repository, times(1))
                    .findByRolesContaining(selectedRole, pageable);
        }
    }

    @ParameterizedTest
    @CsvSource({
            "Test, ALL",
            "Test, ADMIN",
            "gmail.com, USER"
    })
    @DisplayName("Search users by username or email with an optional role filter")
    void getUserSearch_successfully(String search, String role) {
        // Given
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(0, 10);

        String selectedRole = role.equals("ALL") ? null : role;

        org.springframework.data.domain.Page<UserEntity> page = new org.springframework.data.domain.PageImpl<>(
                java.util.List.of(usersTest[0]),
                pageable,
                1);

        if (selectedRole == null) {
            when(repository
                    .findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                            search, search, pageable))
                    .thenReturn(page);
        } else {
            when(repository
                    .findByUsernameContainingIgnoreCaseAndRolesContainingOrEmailContainingIgnoreCaseAndRolesContaining(
                            search, selectedRole, search, selectedRole, pageable))
                    .thenReturn(page);
        }

        // When
        org.springframework.data.domain.Page<com.musicfever.music_fever.dto.user.AdminUserDTO> result = this.service
                .getUserSearch(
                        search, selectedRole, pageable);

        // Then
        assertEquals(1, result.getTotalElements());
        assertEquals(1, result.getContent().size());

        if (selectedRole == null) {
            verify(repository, times(1))
                    .findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                            search, search, pageable);
        } else {
            verify(repository, times(1))
                    .findByUsernameContainingIgnoreCaseAndRolesContainingOrEmailContainingIgnoreCaseAndRolesContaining(
                            search, selectedRole, search, selectedRole, pageable);
        }
    }

    @Test
    @DisplayName("Grant administrator permissions to an existing user")
    void makeAdmin_successfully() {
        // Given
        UserEntity user = usersTest[0];
        user.setId(1L);

        when(repository.findById(1L))
                .thenReturn(Optional.of(user));

        // When
        this.service.makeAdmin(1L);

        // Then
        assertTrue(user.getRoles().contains("ADMIN"));
        assertTrue(user.getRoles().contains("USER"));

        verify(repository, times(1)).findById(1L);
        verify(repository, times(1)).save(user);
    }

    @Test
    @DisplayName("Throw an exception when promoting a nonexistent user")
    void makeAdmin_userNotFound() {
        // Given
        when(repository.findById(4L))
                .thenReturn(Optional.empty());

        // When / Then
        assertThrows(UserNotFoundException.class, () -> {
            this.service.makeAdmin(4L);
        });

        verify(repository, never()).save(any(UserEntity.class));
    }
}
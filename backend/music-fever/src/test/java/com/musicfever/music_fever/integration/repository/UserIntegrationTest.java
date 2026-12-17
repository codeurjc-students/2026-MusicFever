package com.musicfever.music_fever.integration.repository;

import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.UserRepository;
import com.musicfever.music_fever.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.junit.jupiter.api.DisplayName;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@Testcontainers
@ActiveProfiles("test")
@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
public class UserIntegrationTest {
    private final UserRepository repository;
    private final UserService service;

    UserEntity[] usersTest = {
            new UserEntity("Test1", "pass1", "Test1@gmail.com"),
            new UserEntity("Test2", "pass2", "Test2@gmail.com"),
            new UserEntity("Test3", "pass3", "Test3@gmail.com")
    };

    public UserIntegrationTest(UserRepository repository, UserService service) {
        this.repository = repository;
        this.service = service;
    }

    @BeforeEach
    void setup() {
        repository.deleteAll();
        repository.flush();

        // Given
        usersTest = new UserEntity[] {
                new UserEntity("Test1", "pass1", "Test1@gmail.com"),
                new UserEntity("Test2", "pass2", "Test2@gmail.com"),
                new UserEntity("Test3", "pass3", "Test3@gmail.com")
        };

        usersTest[0].setRoles(List.of("USER"));
        usersTest[1].setRoles(List.of("USER", "ADMIN"));
        usersTest[2].setRoles(List.of("ADMIN"));

        repository.saveAllAndFlush(List.of(usersTest));
    }

    @Test
    void shouldReturnUsers_orEmptyOptional() {
        // When
        List<Optional<UserEntity>> obtainedUsers = new ArrayList<>();

        for (int i = 0; i < usersTest.length; i++) {
            obtainedUsers.add(this.service.findByUsername(usersTest[i].getUsername()));
        }
        for (int i = 0; i < obtainedUsers.size(); i++) {
            obtainedUsers.set(i, this.service.findByUsername(this.usersTest[i].getUsername()));
        }
        Optional<UserEntity> obtainedUserEmpty = this.service.findByUsername("Test5");

        // Then
        for (int i = 0; i < usersTest.length; i++) {
            assertTrue(obtainedUsers.get(i).isPresent());
            assertEquals(this.usersTest[i], obtainedUsers.get(i).get());
        }
        assertTrue(obtainedUserEmpty.isEmpty());
    }

    @Test
    @DisplayName("Count users containing a specific role")
    void countByRolesContainingTest() {
        // When
        int admins = repository.countByRolesContaining("ADMIN");
        int users = repository.countByRolesContaining("USER");
        int unknown = repository.countByRolesContaining("UNKNOWN");

        // Then
        assertEquals(2, admins);
        assertEquals(2, users);
        assertEquals(0, unknown);
    }

    @Test
    @DisplayName("Find users by role with pagination")
    void findByRolesContainingTest() {
        // Given
        Pageable pageable = PageRequest.of(0, 1);

        // When
        Page<UserEntity> firstPage = repository
                .findByRolesContaining("ADMIN", pageable);

        Page<UserEntity> secondPage = repository
                .findByRolesContaining("ADMIN", PageRequest.of(1, 1));

        Page<UserEntity> empty = repository
                .findByRolesContaining("UNKNOWN", pageable);

        // Then
        assertEquals(2, firstPage.getTotalElements());
        assertEquals(2, firstPage.getTotalPages());
        assertEquals(1, firstPage.getNumberOfElements());
        assertEquals(1, secondPage.getNumberOfElements());

        List<Long> ids = new ArrayList<>();
        ids.add(firstPage.getContent().getFirst().getId());
        ids.add(secondPage.getContent().getFirst().getId());

        assertTrue(ids.contains(usersTest[1].getId()));
        assertTrue(ids.contains(usersTest[2].getId()));

        assertTrue(empty.isEmpty());
    }

    @Test
    @DisplayName("Search users by username or email ignoring case")
    void findByUsernameOrEmailContainingIgnoreCaseTest() {
        // Given
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<UserEntity> byUsername = repository
                .findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                        "tEsT2", "unknown", pageable);

        Page<UserEntity> byEmail = repository
                .findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                        "unknown", "TEST3@GMAIL.COM", pageable);

        Page<UserEntity> empty = repository
                .findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                        "unknown", "missing@gmail.com", pageable);

        // Then
        assertEquals(1, byUsername.getTotalElements());
        assertEquals(usersTest[1].getId(),
                byUsername.getContent().getFirst().getId());

        assertEquals(1, byEmail.getTotalElements());
        assertEquals(usersTest[2].getId(),
                byEmail.getContent().getFirst().getId());

        assertTrue(empty.isEmpty());
    }

    @Test
    @DisplayName("Search users by username or email restricted to a role")
    void findByUsernameOrEmailAndRoleTest() {
        // Given
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<UserEntity> byUsername = repository
                .findByUsernameContainingIgnoreCaseAndRolesContainingOrEmailContainingIgnoreCaseAndRolesContaining(
                        "TEST2", "ADMIN", "unknown", "ADMIN", pageable);

        Page<UserEntity> byEmail = repository
                .findByUsernameContainingIgnoreCaseAndRolesContainingOrEmailContainingIgnoreCaseAndRolesContaining(
                        "unknown", "ADMIN", "test3@gmail.com", "ADMIN", pageable);

        Page<UserEntity> wrongRole = repository
                .findByUsernameContainingIgnoreCaseAndRolesContainingOrEmailContainingIgnoreCaseAndRolesContaining(
                        "Test1", "ADMIN", "Test1@gmail.com", "ADMIN", pageable);

        // Then
        assertEquals(1, byUsername.getTotalElements());
        assertEquals(usersTest[1].getId(),
                byUsername.getContent().getFirst().getId());

        assertEquals(1, byEmail.getTotalElements());
        assertEquals(usersTest[2].getId(),
                byEmail.getContent().getFirst().getId());

        assertTrue(wrongRole.isEmpty());
    }
}
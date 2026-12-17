
package com.musicfever.music_fever.integration.repository;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDate;
import java.util.List;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;
import org.springframework.transaction.annotation.Transactional;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.enums.InboxMessageStatus;
import com.musicfever.music_fever.model.InboxMessage;
import com.musicfever.music_fever.repository.InboxRepository;

@ActiveProfiles("test")
@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
@Transactional
public class InboxIntegrationTest extends PostgresTestBase {

    // Repositories and tools
    private final InboxRepository repository;
    private final EntityManager entityManager;

    // Test objects
    private static final int TEST_OBJECTS = 4;
    InboxMessage[] messagesTest;

    public InboxIntegrationTest(InboxRepository repository, EntityManager entityManager) {
        this.repository = repository;
        this.entityManager = entityManager;
    }

    @BeforeEach
    void setup() {
        repository.deleteAll();
        repository.flush();

        // Given
        messagesTest = new InboxMessage[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++) {
            messagesTest[i] = new InboxMessage(
                "Test" + i,
                "test" + i + "@gmail.com",
                null,
                "Test message " + i
            );

            messagesTest[i].setCreatedAt(
                LocalDate.of(2026, 1, i + 1)
            );
        }

        messagesTest[0].setRead(false);
        messagesTest[0].setStatus(InboxMessageStatus.NEW);

        messagesTest[1].setRead(true);
        messagesTest[1].setStatus(InboxMessageStatus.NEW);

        messagesTest[2].setRead(false);
        messagesTest[2].setStatus(InboxMessageStatus.RESOLVED);

        messagesTest[3].setRead(true);
        messagesTest[3].setStatus(InboxMessageStatus.RESOLVED);

        repository.saveAllAndFlush(List.of(messagesTest));

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    @DisplayName("Count unread inbox messages")
    void countByReadFalseTest() {
        // When
        int result = repository.countByReadFalse();

        // Then
        assertEquals(2, result);
    }

    @Test
    @DisplayName("Find unread messages ordered by creation date descending")
    void findByReadFalseOrderByCreatedAtDescTest() {
        // Given
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<InboxMessage> result =
            repository.findByReadFalseOrderByCreatedAtDesc(pageable);

        // Then
        assertEquals(2, result.getTotalElements());
        assertEquals(2, result.getNumberOfElements());

        assertEquals(
            messagesTest[2].getId(),
            result.getContent().get(0).getId()
        );

        assertEquals(
            messagesTest[0].getId(),
            result.getContent().get(1).getId()
        );

        for (InboxMessage message : result.getContent()) {
            assertFalse(message.isRead());
        }
    }

    @Test
    @DisplayName("Find messages by status ordered by creation date descending")
    void findByStatusOrderByCreatedAtDescTest() {
        // Given
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<InboxMessage> result =
            repository.findByStatusOrderByCreatedAtDesc(
                InboxMessageStatus.RESOLVED, pageable
            );

        // Then
        assertEquals(2, result.getTotalElements());
        assertEquals(2, result.getNumberOfElements());

        assertEquals(
            messagesTest[3].getId(),
            result.getContent().get(0).getId()
        );

        assertEquals(
            messagesTest[2].getId(),
            result.getContent().get(1).getId()
        );

        for (InboxMessage message : result.getContent()) {
            assertEquals(
                InboxMessageStatus.RESOLVED,
                message.getStatus()
            );
        }
    }

    @Test
    @DisplayName("Find all inbox messages ordered by creation date with pagination")
    void findAllByOrderByCreatedAtDescTest() {
        // Given
        Pageable firstPageable = PageRequest.of(0, 2);
        Pageable secondPageable = PageRequest.of(1, 2);

        // When
        Page<InboxMessage> firstPage =
            repository.findAllByOrderByCreatedAtDesc(firstPageable);

        Page<InboxMessage> secondPage =
            repository.findAllByOrderByCreatedAtDesc(secondPageable);

        // Then
        assertEquals(4, firstPage.getTotalElements());
        assertEquals(2, firstPage.getTotalPages());
        assertEquals(2, firstPage.getNumberOfElements());
        assertEquals(2, secondPage.getNumberOfElements());

        assertEquals(
            messagesTest[3].getId(),
            firstPage.getContent().get(0).getId()
        );

        assertEquals(
            messagesTest[2].getId(),
            firstPage.getContent().get(1).getId()
        );

        assertEquals(
            messagesTest[1].getId(),
            secondPage.getContent().get(0).getId()
        );

        assertEquals(
            messagesTest[0].getId(),
            secondPage.getContent().get(1).getId()
        );
    }
}

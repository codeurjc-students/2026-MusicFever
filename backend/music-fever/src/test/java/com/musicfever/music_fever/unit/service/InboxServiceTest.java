
package com.musicfever.music_fever.unit.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.musicfever.music_fever.controller.InboxController.InboxMessageRequest;
import com.musicfever.music_fever.dto.inbox.InboxMessageDTO;
import com.musicfever.music_fever.enums.InboxMessageStatus;
import com.musicfever.music_fever.exception.InboxMessageNotFoundException;
import com.musicfever.music_fever.mapper.model.InboxMapper;
import com.musicfever.music_fever.model.InboxMessage;
import com.musicfever.music_fever.repository.InboxRepository;
import com.musicfever.music_fever.service.InboxService;

public class InboxServiceTest {

    // Mocks and tools
    InboxService service;
    InboxRepository repository;
    InboxMapper mapper;

    // Test objects
    InboxMessage messageTest;
    Pageable pageable;

    @BeforeEach
    void setup() {
        // Given
        repository = mock(InboxRepository.class);
        mapper = Mappers.getMapper(InboxMapper.class);

        service = new InboxService(repository, mapper);

        messageTest = new InboxMessage(
            "Alice",
            "alice@gmail.com",
            null,
            "Test message"
        );

        pageable = PageRequest.of(0, 10);
    }

    @Test
    @DisplayName("Get the number of unread inbox messages")
    void getNumberOfUnreadMessages_successfully() {
        // Given
        when(repository.countByReadFalse()).thenReturn(3);

        // When
        int result = service.getNumberOfUnreadMessages();

        // Then
        assertEquals(3, result);
        verify(repository, times(1)).countByReadFalse();
    }

    @Test
    @DisplayName("Get all inbox messages ordered by creation date")
    void getInboxPage_withoutFilter() {
        // Given
        Page<InboxMessage> page = new PageImpl<>(
            List.of(messageTest),
            pageable,
            1
        );

        when(repository.findAllByOrderByCreatedAtDesc(pageable)).thenReturn(page);

        // When
        Page<InboxMessageDTO> result = service.getInboxPage(null, pageable);

        // Then
        assertEquals(1, result.getTotalElements());
        assertEquals(1, result.getContent().size());

        verify(repository, times(1)).findAllByOrderByCreatedAtDesc(pageable);
    }

    @Test
    @DisplayName("Get only unread inbox messages")
    void getInboxPage_unreadFilter() {
        // Given
        Page<InboxMessage> page = new PageImpl<>(
            List.of(messageTest),
            pageable,
            1
        );

        when(repository.findByReadFalseOrderByCreatedAtDesc(pageable)).thenReturn(page);

        // When
        Page<InboxMessageDTO> result = service.getInboxPage("UNREAD", pageable);

        // Then
        assertEquals(1, result.getTotalElements());
        assertEquals(1, result.getContent().size());

        verify(repository, times(1)).findByReadFalseOrderByCreatedAtDesc(pageable);
    }

    @Test
    @DisplayName("Get only resolved inbox messages")
    void getInboxPage_resolvedFilter() {
        // Given
        messageTest.setStatus(InboxMessageStatus.RESOLVED);

        Page<InboxMessage> page = new PageImpl<>(
            List.of(messageTest),
            pageable,
            1
        );

        when(repository.findByStatusOrderByCreatedAtDesc(
            InboxMessageStatus.RESOLVED, pageable
        )).thenReturn(page);

        // When
        Page<InboxMessageDTO> result = service.getInboxPage("RESOLVED", pageable);

        // Then
        assertEquals(1, result.getTotalElements());
        assertEquals(1, result.getContent().size());

        verify(repository, times(1))
            .findByStatusOrderByCreatedAtDesc(
                InboxMessageStatus.RESOLVED, pageable
            );
    }

    @ParameterizedTest
    @ValueSource(strings = {"INVALID", "READ", "", "unread"})
    @DisplayName("Reject invalid inbox filters")
    void getInboxPage_invalidFilter(String filter) {
        // When
        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.getInboxPage(filter, pageable)
        );

        // Then
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(repository);
    }

    @Test
    @DisplayName("Mark an existing inbox message as read")
    void setInboxMessageToRead_successfully() {
        // Given
        when(repository.findById(1L)).thenReturn(Optional.of(messageTest));

        // When
        service.setInboxMessageToRead(1L);

        // Then
        assertTrue(messageTest.isRead());

        verify(repository, times(1)).findById(1L);
        verify(repository, times(1)).save(messageTest);
    }

    @Test
    @DisplayName("Mark an existing inbox message as resolved")
    void setInboxMessageToResolved_successfully() {
        // Given
        when(repository.findById(1L)).thenReturn(Optional.of(messageTest));

        // When
        service.setInboxMessageToResolved(1L);

        // Then
        assertEquals(InboxMessageStatus.RESOLVED, messageTest.getStatus());

        verify(repository, times(1)).findById(1L);
        verify(repository, times(1)).save(messageTest);
    }

    @ParameterizedTest
    @ValueSource(strings = {"read", "resolved"})
    @DisplayName("Throw an exception when the inbox message does not exist")
    void inboxOperations_messageNotFound(String operation) {
        // Given
        when(repository.findById(4L))
            .thenReturn(Optional.empty());

        // When / Then
        assertThrows(InboxMessageNotFoundException.class, () -> {
            switch (operation) {
                case "read" -> service.setInboxMessageToRead(4L);
                case "resolved" -> service.setInboxMessageToResolved(4L);
            }
        });

        verify(repository, times(1)).findById(4L);
        verify(repository, never()).save(any(InboxMessage.class));
    }

    @Test
    @DisplayName("Save a new inbox message")
    void addMessage_successfully() {
        // Given
        InboxMessageRequest request = new InboxMessageRequest(
            "Alice",
            "alice@gmail.com",
            null,
            "Test message"
        );

        // When
        service.addMessage(request);

        // Then
        ArgumentCaptor<InboxMessage> captor = ArgumentCaptor.forClass(InboxMessage.class);
        verify(repository, times(1)).save(captor.capture());

        InboxMessage saved = captor.getValue();
        assertNotNull(saved);
    }
}
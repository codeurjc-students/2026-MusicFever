package com.musicfever.music_fever.unit.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mapstruct.factory.Mappers;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;

import com.musicfever.music_fever.dto.faq.FaqDTO;
import com.musicfever.music_fever.mapper.model.FaqMapper;
import com.musicfever.music_fever.model.Faq;
import com.musicfever.music_fever.repository.FaqRepository;
import com.musicfever.music_fever.service.FaqService;
import com.musicfever.music_fever.service.UserService;

public class FaqServiceTest {

    // Mocks and tools
    FaqService service;
    FaqRepository repository;
    FaqMapper mapper;
    UserService userService;

    // Test Objects
    private static final int TEST_OBJECTS = 3;

    Faq[] faqTestArray;
    Pageable pageable;

    @BeforeEach
    void setup() {
        // Given
        repository = mock(FaqRepository.class);
        userService = mock(UserService.class);
        mapper = Mappers.getMapper(FaqMapper.class);

        service = new FaqService(repository, mapper, userService);

        faqTestArray = new Faq[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++) {
            faqTestArray[i] = new Faq(
                "Test Question " + i,
                "Test Answer " + i,
                i != 1
            );
            faqTestArray[i].setId((long) i);
        }

        pageable = PageRequest.of(0, 10);
    }

    @Test
    @DisplayName("Get only visible FAQs for anonymous users")
    void getFaqPage_givenAnonymousUser() {
        // Given
        List<Faq> visibleFaqs = List.of(
            faqTestArray[0], faqTestArray[2]
        );

        Page<Faq> page = new PageImpl<>(visibleFaqs, pageable, 2);

        when(repository.findAllByVisibleTrueOrderByIdAsc(pageable))
            .thenReturn(page);

        // When
        Page<FaqDTO> result = service.getFaqPage(null, pageable);

        // Then
        assertEquals(2, result.getTotalElements());
        assertEquals(2, result.getContent().size());

        assertEquals(0L, result.getContent().get(0).id());
        assertEquals(2L, result.getContent().get(1).id());

        assertTrue(result.getContent().stream().allMatch(FaqDTO::visible));

        verify(repository).findAllByVisibleTrueOrderByIdAsc(pageable);
        verifyNoInteractions(userService);
    }

    @Test
    @DisplayName("Get all FAQs including hidden entries for administrators")
    void getFaqPage_givenAdminUser() {
        // Given
        Page<Faq> page = new PageImpl<>(
            List.of(faqTestArray), pageable, TEST_OBJECTS
        );

        when(userService.checkIfActiveUserIsAdmin("Admin"))
            .thenReturn(true);

        when(repository.findAllByOrderByIdAsc(pageable))
            .thenReturn(page);

        // When
        Page<FaqDTO> result = service.getFaqPage("Admin", pageable);

        // Then
        assertEquals(TEST_OBJECTS, result.getTotalElements());
        assertEquals(TEST_OBJECTS, result.getContent().size());

        assertEquals("Test Question 1", result.getContent().get(1).question());
        assertFalse(result.getContent().get(1).visible());

        verify(repository).findAllByOrderByIdAsc(pageable);
        verify(repository, never())
            .findAllByVisibleTrueOrderByIdAsc(pageable);
    }

    @Test
    @DisplayName("Get only visible FAQs for non-administrator users")
    void getFaqPage_givenNonAdminUser() {
        // Given
        Page<Faq> page = new PageImpl<>(
            List.of(faqTestArray[0], faqTestArray[2]),
            pageable,
            2
        );

        when(userService.checkIfActiveUserIsAdmin("User"))
            .thenReturn(false);

        when(repository.findAllByVisibleTrueOrderByIdAsc(pageable))
            .thenReturn(page);

        // When
        Page<FaqDTO> result = service.getFaqPage("User", pageable);

        // Then
        assertEquals(2, result.getTotalElements());
        assertTrue(result.getContent().stream().allMatch(FaqDTO::visible));

        verify(repository).findAllByVisibleTrueOrderByIdAsc(pageable);
        verify(repository, never()).findAllByOrderByIdAsc(pageable);
    }

    @Test
    @DisplayName("Get only visible FAQs when the username is empty")
    void getFaqPage_givenEmptyUsername() {
        // Given
        Page<Faq> page = new PageImpl<>(
            List.of(faqTestArray[0], faqTestArray[2]),
            pageable,
            2
        );

        when(repository.findAllByVisibleTrueOrderByIdAsc(pageable))
            .thenReturn(page);

        // When
        Page<FaqDTO> result = service.getFaqPage("", pageable);

        // Then
        assertEquals(2, result.getTotalElements());

        verifyNoInteractions(userService);
        verify(repository).findAllByVisibleTrueOrderByIdAsc(pageable);
    }

    @Test
    @DisplayName("Add a new FAQ when the user is an administrator")
    void addFaq_givenAdminUser() {
        // Given
        FaqDTO dto = new FaqDTO(
            null,
            "New Question",
            "New Answer",
            false
        );

        when(userService.checkIfActiveUserIsAdmin("Admin"))
            .thenReturn(true);

        // When
        FaqDTO result = service.addFaq("Admin", dto);

        // Then
        assertEquals("New Question", result.question());
        assertEquals("New Answer", result.answer());
        assertFalse(result.visible());

        verify(repository).save(argThat(faq ->
            faq.getQuestion().equals(dto.question()) &&
            faq.getAnswer().equals(dto.answer()) &&
            faq.isVisible() == dto.visible()
        ));
    }

    @Test
    @DisplayName("Modify a FAQ when the user is an administrator")
    void modifyFaq_givenAdminUser() {
        // Given
        FaqDTO dto = new FaqDTO(
            null,
            "Updated Question",
            "Updated Answer",
            true
        );

        when(userService.checkIfActiveUserIsAdmin("Admin"))
            .thenReturn(true);

        // When
        FaqDTO result = service.modifyFaq("Admin", dto, 1L);

        // Then
        assertEquals(1L, result.id());
        assertEquals("Updated Question", result.question());
        assertEquals("Updated Answer", result.answer());
        assertTrue(result.visible());

        verify(repository).save(argThat(faq ->
            faq.getId().equals(1L) &&
            faq.getQuestion().equals(dto.question()) &&
            faq.getAnswer().equals(dto.answer()) &&
            faq.isVisible() == dto.visible()
        ));
    }

    @Test
    @DisplayName("Delete a FAQ when the user is an administrator")
    void deleteFaq_givenAdminUser() {
        // Given
        when(userService.checkIfActiveUserIsAdmin("Admin"))
            .thenReturn(true);

        // When
        service.deleteFaq("Admin", 1L);

        // Then
        verify(repository).deleteById(1L);
    }

    @ParameterizedTest
    @ValueSource(strings = {"add", "modify", "delete"})
    @DisplayName("Reject FAQ modifications when the user is not an administrator")
    void modifyFaqs_givenNonAdminUser(String operation) {
        // Given
        FaqDTO dto = mapper.toDTO(faqTestArray[0]);

        when(userService.checkIfActiveUserIsAdmin("User"))
            .thenReturn(false);

        // When / Then
        assertThrows(AccessDeniedException.class, () -> {
            switch (operation) {
                case "add" ->
                    service.addFaq("User", dto);

                case "modify" ->
                    service.modifyFaq("User", dto, 1L);

                case "delete" ->
                    service.deleteFaq("User", 1L);
            }
        });

        verifyNoInteractions(repository);
    }
}
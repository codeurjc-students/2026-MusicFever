
package com.musicfever.music_fever.integration.repository;

import static org.junit.jupiter.api.Assertions.*;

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
import com.musicfever.music_fever.model.Faq;
import com.musicfever.music_fever.repository.FaqRepository;

@ActiveProfiles("test")
@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
@Transactional
public class FaqIntegrationTest extends PostgresTestBase {

    // Repositories and tools
    private final FaqRepository repository;
    private final EntityManager entityManager;

    // Test Objects
    private static final int TEST_OBJECTS = 4;
    Faq[] faqTestArray;

    public FaqIntegrationTest(FaqRepository repository, EntityManager entityManager) {
        this.repository = repository;
        this.entityManager = entityManager;
    }

    @BeforeEach
    void setup() {
        repository.deleteAll();
        repository.flush();

        // Given
        faqTestArray = new Faq[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++) {
            faqTestArray[i] = new Faq(
                "Test Question " + i,
                "Test Answer " + i,
                i % 2 == 0
            );

            faqTestArray[i] = repository.save(faqTestArray[i]);
        }

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    @DisplayName("Find all FAQs ordered by ID regardless of visibility")
    void findAllByOrderByIdAscTest() {
        // Given
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<Faq> result =
            repository.findAllByOrderByIdAsc(pageable);

        // Then
        assertEquals(TEST_OBJECTS, result.getTotalElements());
        assertEquals(TEST_OBJECTS, result.getContent().size());

        for (int i = 0; i < TEST_OBJECTS; i++) {
            Faq faq = result.getContent().get(i);

            assertEquals(faqTestArray[i].getId(), faq.getId());
            assertEquals(faqTestArray[i].getQuestion(), faq.getQuestion());
            assertEquals(faqTestArray[i].getAnswer(), faq.getAnswer());
            assertEquals(faqTestArray[i].isVisible(), faq.isVisible());
        }
    }

    @Test
    @DisplayName("Find only visible FAQs ordered by ID")
    void findAllByVisibleTrueOrderByIdAscTest() {
        // Given
        Pageable pageable = PageRequest.of(0, 10);

        // When
        Page<Faq> result =
            repository.findAllByVisibleTrueOrderByIdAsc(pageable);

        // Then
        assertEquals(2, result.getTotalElements());
        assertEquals(2, result.getContent().size());

        assertEquals(
            faqTestArray[0].getId(),
            result.getContent().get(0).getId()
        );

        assertEquals(
            faqTestArray[2].getId(),
            result.getContent().get(1).getId()
        );

        assertTrue(result.getContent().stream().allMatch(Faq::isVisible));
    }

    @Test
    @DisplayName("Return all FAQs across multiple pages in ascending ID order")
    void findAllByOrderByIdAsc_givenPagination() {
        // Given
        Pageable firstPage = PageRequest.of(0, 2);
        Pageable secondPage = PageRequest.of(1, 2);

        // When
        Page<Faq> firstResult =
            repository.findAllByOrderByIdAsc(firstPage);

        Page<Faq> secondResult =
            repository.findAllByOrderByIdAsc(secondPage);

        // Then
        assertEquals(4, firstResult.getTotalElements());
        assertEquals(2, firstResult.getTotalPages());

        assertEquals(2, firstResult.getContent().size());
        assertEquals(2, secondResult.getContent().size());

        assertEquals(
            faqTestArray[0].getId(),
            firstResult.getContent().get(0).getId()
        );

        assertEquals(
            faqTestArray[1].getId(),
            firstResult.getContent().get(1).getId()
        );

        assertEquals(
            faqTestArray[2].getId(),
            secondResult.getContent().get(0).getId()
        );

        assertEquals(
            faqTestArray[3].getId(),
            secondResult.getContent().get(1).getId()
        );
    }

    @Test
    @DisplayName("Paginate visible FAQs without including hidden entries")
    void findAllByVisibleTrueOrderByIdAsc_givenPagination() {
        // Given
        Pageable firstPage = PageRequest.of(0, 1);
        Pageable secondPage = PageRequest.of(1, 1);

        // When
        Page<Faq> firstResult =
            repository.findAllByVisibleTrueOrderByIdAsc(firstPage);

        Page<Faq> secondResult =
            repository.findAllByVisibleTrueOrderByIdAsc(secondPage);

        // Then
        assertEquals(2, firstResult.getTotalElements());
        assertEquals(2, firstResult.getTotalPages());

        assertEquals(1, firstResult.getContent().size());
        assertEquals(1, secondResult.getContent().size());

        assertEquals(
            faqTestArray[0].getId(),
            firstResult.getContent().getFirst().getId()
        );

        assertEquals(
            faqTestArray[2].getId(),
            secondResult.getContent().getFirst().getId()
        );
    }

    @Test
    @DisplayName("Return an empty page when no visible FAQs exist")
    void findAllByVisibleTrueOrderByIdAsc_givenNoVisibleFaqs() {
        // Given
        for (Faq faq : repository.findAll()) {
            faq.setVisible(false);
            repository.save(faq);
        }

        entityManager.flush();
        entityManager.clear();

        // When
        Page<Faq> result =
            repository.findAllByVisibleTrueOrderByIdAsc(
                PageRequest.of(0, 10)
            );

        // Then
        assertTrue(result.isEmpty());
        assertEquals(0, result.getTotalElements());
    }
}

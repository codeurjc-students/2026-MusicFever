package com.musicfever.music_fever.e2e;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.dto.faq.FaqDTO;
import com.musicfever.music_fever.model.Faq;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.FaqRepository;
import com.musicfever.music_fever.repository.UserRepository;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.response.Response;

@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
public class FaqE2ETest extends PostgresTestBase {

    // Repositories
    private final FaqRepository repository;
    private final UserRepository userRepository;

    @LocalServerPort
    int port;

    // Test Objects
    private static final String BASE_URL = "/api/v1/faqs";
    private static final String PASSWORD = "test1234";

    String username;
    String adminUsername;

    Map<String, String> userCookies;
    Map<String, String> adminCookies;

    Faq[] faqTestArray;

    public FaqE2ETest(FaqRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    @BeforeEach
    void setup() {
        // Given
        RestAssured.port = port;

        repository.deleteAll();
        repository.flush();

        username = "user" + UUID.randomUUID()
            .toString().substring(0, 8);

        adminUsername = "admin" + UUID.randomUUID()
            .toString().substring(0, 8);

        registerUser(username);
        registerUser(adminUsername);

        UserEntity admin = userRepository
            .findByUsername(adminUsername)
            .orElseThrow();

        admin.setRoles(List.of("USER", "ADMIN"));
        userRepository.saveAndFlush(admin);

        userCookies = loginUser(username);
        adminCookies = loginUser(adminUsername);

        faqTestArray = new Faq[3];

        faqTestArray[0] = repository.save(
            new Faq("Question 0", "Answer 0", true)
        );

        faqTestArray[1] = repository.save(
            new Faq("Question 1", "Answer 1", false)
        );

        faqTestArray[2] = repository.save(
            new Faq("Question 2", "Answer 2", true)
        );

        repository.flush();
    }

    @Test
    @DisplayName("Get only visible FAQs as an anonymous user")
    void getFaqPage_givenAnonymousUser() {
        // When
        Response response = given()
            .get(BASE_URL);

        // Then
        response.then().statusCode(200)
            .body("totalElements", is(2))
            .body("content.question", contains(
                "Question 0", "Question 2"
            ))
            .body("content.visible", everyItem(is(true)));
    }

    @Test
    @DisplayName("Get only visible FAQs as a registered user")
    void getFaqPage_givenRegisteredUser() {
        // When
        Response response = given()
            .cookies(userCookies)
            .get(BASE_URL);

        // Then
        response.then().statusCode(200)
            .body("totalElements", is(2))
            .body("content.question", contains(
                "Question 0", "Question 2"
            ));
    }

    @Test
    @DisplayName("Get all FAQs including hidden entries as an administrator")
    void getFaqPage_givenAdminUser() {
        // Given
        Response csrfResponse = getCsrfToken(adminCookies);

        // When
        Response response = given()
            .cookies(adminCookies)
            .cookies(csrfResponse.getCookies())
            .header("X-XSRF-TOKEN", csrfResponse.jsonPath().getString("token"))
            .contentType(ContentType.JSON)
            .get(BASE_URL);

        // Then
        response.then().statusCode(200)
            .body("totalElements", is(3))
            .body("content.question", contains(
                "Question 0", "Question 1", "Question 2"
            ))
            .body("content[1].visible", is(false));
    }

    @Test
    @DisplayName("Get paginated visible FAQs")
    void getFaqPage_givenPagination() {
        // When
        Response first = given()
            .queryParam("page", 0)
            .queryParam("size", 1)
            .get(BASE_URL);

        Response second = given()
            .queryParam("page", 1)
            .queryParam("size", 1)
            .get(BASE_URL);

        // Then
        first.then().statusCode(200)
            .body("totalElements", is(2))
            .body("totalPages", is(2))
            .body("content", hasSize(1))
            .body("content[0].question", is("Question 0"));

        second.then().statusCode(200)
            .body("content", hasSize(1))
            .body("content[0].question", is("Question 2"));
    }

    @Test
    @DisplayName("Add a FAQ as an administrator")
    void addFaq_givenAdminUser() {
        // Given
        FaqDTO dto = new FaqDTO(
            null,
            "New Question",
            "New Answer",
            false
        );

        Response csrfResponse = getCsrfToken(adminCookies);

        // When
        Response response = given()
            .cookies(adminCookies)
            .cookies(csrfResponse.getCookies())
            .header("X-XSRF-TOKEN", csrfResponse.jsonPath().getString("token"))
            .contentType(ContentType.JSON)
            .body(dto)
            .post(BASE_URL + "/add");

        // Then
        response.then().statusCode(200)
            .body("question", is("New Question"))
            .body("answer", is("New Answer"))
            .body("visible", is(false));

        List<Faq> results = repository.findAll();

        assertEquals(4, results.size());

        Faq saved = results.stream()
            .filter(faq -> faq.getQuestion().equals("New Question"))
            .findFirst()
            .orElseThrow();

        assertEquals("New Answer", saved.getAnswer());
        assertFalse(saved.isVisible());
    }

    @Test
    @DisplayName("Modify a FAQ as an administrator")
    void modifyFaq_givenAdminUser() {
        // Given
        Long id = faqTestArray[0].getId();
        Response csrfResponse = getCsrfToken(adminCookies);

        FaqDTO dto = new FaqDTO(
            id,
            "Updated Question",
            "Updated Answer",
            false
        );

        // When
        Response response = given()
            .cookies(adminCookies)
            .cookies(csrfResponse.getCookies())
            .header("X-XSRF-TOKEN", csrfResponse.jsonPath().getString("token"))
            .contentType(ContentType.JSON)
            .body(dto)
            .patch(BASE_URL + "/{id}", id);

        // Then
        response.then().statusCode(200)
            .body("id", is(id.intValue()))
            .body("question", is("Updated Question"))
            .body("answer", is("Updated Answer"))
            .body("visible", is(false));

        Faq saved = repository.findById(id).orElseThrow();

        assertEquals("Updated Question", saved.getQuestion());
        assertEquals("Updated Answer", saved.getAnswer());
        assertFalse(saved.isVisible());
    }

    @Test
    @DisplayName("Delete a FAQ as an administrator")
    void deleteFaq_givenAdminUser() {
        // Given
        Long id = faqTestArray[0].getId();
        Response csrfResponse = getCsrfToken(adminCookies);

        // When
        Response response = given()
            .cookies(adminCookies)
            .cookies(csrfResponse.getCookies())
            .header("X-XSRF-TOKEN", csrfResponse.jsonPath().getString("token"))
            .contentType(ContentType.JSON)
            .delete(BASE_URL + "/delete/{id}", id);

        // Then
        response.then().statusCode(200);

        assertTrue(repository.findById(id).isEmpty());
        assertEquals(2, repository.count());
    }

    @Test
    @DisplayName("Reject FAQ creation by a non-administrator")
    void addFaq_givenNonAdminUser() {
        // Given
        FaqDTO dto = new FaqDTO(
            null, "New Question", "New Answer", true
        );

        // When
        Response response = given()
            .cookies(userCookies)
            .contentType(ContentType.JSON)
            .body(dto)
            .post(BASE_URL + "/add");

        // Then
        response.then().statusCode(403);

        assertEquals(3, repository.count());
    }

    @Test
    @DisplayName("Reject FAQ modification by a non-administrator")
    void modifyFaq_givenNonAdminUser() {
        // Given
        Long id = faqTestArray[0].getId();

        FaqDTO dto = new FaqDTO(
            id, "Unauthorized Question", "Unauthorized Answer", false
        );

        // When
        Response response = given()
            .cookies(userCookies)
            .contentType(ContentType.JSON)
            .body(dto)
            .patch(BASE_URL + "/{id}", id);

        // Then
        response.then().statusCode(403);

        Faq saved = repository.findById(id).orElseThrow();

        assertEquals("Question 0", saved.getQuestion());
        assertTrue(saved.isVisible());
    }

    @Test
    @DisplayName("Reject FAQ deletion by a non-administrator")
    void deleteFaq_givenNonAdminUser() {
        // Given
        Long id = faqTestArray[0].getId();

        // When
        Response response = given()
            .cookies(userCookies)
            .delete(BASE_URL + "/delete/{id}", id);

        // Then
        response.then().statusCode(403);

        assertTrue(repository.existsById(id));
        assertEquals(3, repository.count());
    }

    // Test helpers
    private Response getCsrfToken(Map<String, String> cookies) {
        return given()
            .cookies(cookies)
            .get("/api/v1/auth/csrf");
    }

    private void registerUser(String name) {
        Response csrfResponse = given().get("/api/v1/auth/csrf");
        csrfResponse.then().statusCode(200);

        String csrfToken = csrfResponse.jsonPath().getString("token");
        given()
            .cookies(csrfResponse.getCookies())
            .header("X-XSRF-TOKEN", csrfToken)
            .contentType(ContentType.JSON)
            .body(Map.of(
                "username", name,
                "email", name + "@test.com",
                "password", PASSWORD
            ))
            .post("/api/v1/auth/register")
            .then().statusCode(200);
    }

    private Map<String, String> loginUser(String name) {
        // Given
        Response csrfResponse = given().get("/api/v1/auth/csrf");
        String csrfToken = csrfResponse.jsonPath().getString("token");

        // When
        Response response = given()
            .cookies(csrfResponse.getCookies())
            .header("X-XSRF-TOKEN", csrfToken)
            .contentType(ContentType.JSON)
            .body(Map.of(
                "username", name,
                "password", PASSWORD
            ))
            .post("/api/v1/auth/login");

        // Then
        response.then().statusCode(200);
        return response.getCookies();
    }
}
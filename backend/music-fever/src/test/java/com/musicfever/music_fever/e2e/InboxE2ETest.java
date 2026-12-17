
package com.musicfever.music_fever.e2e;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.*;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import com.musicfever.music_fever.enums.InboxMessageCategory;
import com.musicfever.music_fever.model.InboxMessage;
import com.musicfever.music_fever.repository.InboxRepository;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
public class InboxE2ETest {

    @LocalServerPort
    int port;

    @Autowired
    InboxRepository repository;

    private static final String BASE_URL = "/api/v1/inbox";

    private String username;
    private String email;

    @BeforeEach
    void setUp() {
        // Given
        RestAssured.port = port;

        username = "test" + UUID.randomUUID().toString().substring(0, 8);
        email = username + "@example.com";
    }

    @ParameterizedTest
    @EnumSource(InboxMessageCategory.class)
    @DisplayName("Send an inbox message successfully")
    void sendMessage_returns201(InboxMessageCategory category) {
        // Given
        String message = "Test inbox message";

        Map<String, String> body = Map.of(
            "username", username,
            "email", email,
            "category", category.name(),
            "message", message
        );

        // When
        Response response = csrfRequest()
            .contentType(ContentType.JSON)
            .body(body)
            .post(BASE_URL);

        // Then
        response.then().statusCode(201);

        InboxMessage saved = repository.findAll().stream()
            .filter(inbox -> username.equals(inbox.getUsername()))
            .findFirst()
            .orElseThrow();

        assertEquals(username, saved.getUsername());
        assertEquals(email, saved.getEmail());
        assertEquals(category, saved.getCategory());
        assertEquals(message, saved.getMessage());

        assertFalse(saved.isRead());
        assertNotNull(saved.getCreatedAt());
    }

    @Test
    @DisplayName("Reject inbox messages without a CSRF token")
    void sendMessage_withoutCsrfToken_returns403() {
        // Given
        Map<String, String> body = Map.of(
            "username", username,
            "email", email,
            "category", InboxMessageCategory.values()[0].name(),
            "message", "Test message"
        );

        // When
        Response response = given()
            .contentType(ContentType.JSON)
            .body(body)
            .post(BASE_URL);

        // Then
        response.then().statusCode(403);

        boolean exists = repository.findAll().stream().anyMatch(inbox -> username.equals(inbox.getUsername()));

        assertFalse(exists);
    }

    private RequestSpecification csrfRequest() {
        Map<String, String> cookies = new HashMap<>();

        Response response = given().get("/api/v1/auth/csrf");

        response.then().statusCode(200);

        cookies.putAll(response.getCookies());

        String token = response.jsonPath().getString("token");
        String headerName = response.jsonPath().getString("headerName");

        return given().cookies(cookies).header(headerName, token);
    }
}

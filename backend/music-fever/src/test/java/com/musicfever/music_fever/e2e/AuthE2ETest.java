package com.musicfever.music_fever.e2e;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
public class AuthE2ETest {
    @LocalServerPort
    int port;

    private static final String BASE_URL = "/api/v1/auth";
    private static final String CSRF_COOKIE = "__Host-XSRF-TOKEN";

    private String username;
    private String email;
    private static final String PASSWORD = "test1234";

    @BeforeEach
    void setUp() {
        RestAssured.port = port;

        username = "test" + UUID.randomUUID().toString().substring(0, 8);
        email = username + "@gmail.com";

        Map<String, String> body = Map.of(
            "username", username,
            "email", email,
            "password", PASSWORD
        );

        csrfRequest(new HashMap<>())
            .contentType(ContentType.JSON)
            .body(body)
            .post(BASE_URL + "/register")
            .then().statusCode(200);
    }

    private RequestSpecification csrfRequest(Map<String, String> cookies) {
        Response response = given().cookies(cookies).get(BASE_URL + "/csrf");
        response.then().statusCode(200).body("token", notNullValue()).body("headerName", notNullValue());
        cookies.putAll(response.getCookies());

        String token = response.jsonPath().getString("token");
        String headerName = response.jsonPath().getString("headerName");

        return given().cookies(cookies).header(headerName, token);
    }

    private Response login(boolean usernameMode) {
        Map<String, String> body = Map.of(
            usernameMode ? "username" : "email",
            usernameMode ? username : email,
            "password", PASSWORD
        );

        return csrfRequest(new HashMap<>())
            .contentType(ContentType.JSON)
            .body(body)
            .post(BASE_URL + "/login");
    }

    /* Login */

    @Test
    @DisplayName("Log in using an email address")
    void loginUser_withEmail_returns200() {
        // When
        Response response = this.login(false);

        // Then
        response.then().statusCode(200);
    }

    @Test
    @DisplayName("Log in using a username")
    void loginUser_withUsername_returns200() {
        // When
        Response response = this.login(true);

        // Then
        response.then().statusCode(200);
    }

    @Test
    @DisplayName("Reject login when the user does not exist")
    void loginUser_returns409() {
        // Given
        Map<String, String> body = Map.of(
            "username", "doesNotExist",
            "password", PASSWORD
        );

        // When
        Response response = csrfRequest(new HashMap<>())
            .contentType(ContentType.JSON)
            .body(body)
            .post(BASE_URL + "/login");

        // Then
        response.then()
            .statusCode(409)
            .body("status", is("FAILURE"))
            .body("message", is("Username or password not valid"));
    }

    /* Register */

    @Test
    @DisplayName("Register a new user successfully")
    void registerUser_returns200() {
        // Given
        String username = "Test" + UUID.randomUUID().toString().substring(0, 8);
        Map<String, String> body = Map.of("username", username, "email", username + "@gmail.com", "password", "test1234");

        // When
        Response response = csrfRequest(new HashMap<>()).contentType(ContentType.JSON).body(body).post(BASE_URL + "/register");

        // Then
        response.then().statusCode(200);
    }

    @Test
    @DisplayName("Reject registration when the username already exists")
    void registerUser_returns409() {
        // Given
        Map<String, String> body = Map.of(
            "username", username,
            "email", email,
            "password", PASSWORD
        );

        // When
        Response response = csrfRequest(new HashMap<>())
            .contentType(ContentType.JSON)
            .body(body)
            .post(BASE_URL + "/register");

        // Then
        response.then().statusCode(409);
    }

    /* Active User */

    @Test
    @DisplayName("Retrieve the authenticated user with the correct data")
    void getActiveUser_returns200_withCorrectData() {
        // Given
        Response loginResponse = this.login(true);
        loginResponse.then().statusCode(200);

        Map<String, String> cookies = loginResponse.getCookies();

        // When
        Response response = given().cookies(cookies).get(BASE_URL + "/me");

        // Then
        response.then().statusCode(200).body("username", is(username));
    }

    @Test
    @DisplayName("Return no content when there is no authenticated user")
    void getActiveUser_givenAnonymousUser_returns204() {
        // When
        Response response = given().get(BASE_URL + "/me");

        // Then
        response.then().statusCode(204);
    }

    /* Logout */

    @Test
    @DisplayName("Log out an authenticated user successfully")
    void logoutUser_returns204() {
        // Given
        Response loginResponse = this.login(true);
        loginResponse.then().statusCode(200);

        Map<String, String> cookies = new HashMap<>(loginResponse.getCookies());

        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/logout");

        // Then
        response.then().statusCode(204);
    }

    @Test
    @DisplayName("Reject logout requests from unauthenticated users")
    void logoutUser_givenAnonymousUser_returns401() {
        // When
        Response response = csrfRequest(new HashMap<>()).post(BASE_URL + "/logout");

        // Then
        response.then().statusCode(401);
    }

    /* CSRF Token */

    @Test
    @DisplayName("Generate a CSRF token for anonymous users")
    void getCsrfToken_returns200() {
        // When
        Response response = given().get(BASE_URL + "/csrf");

        // Then
        response.then().statusCode(200).body("token", not(emptyOrNullString()))
            .body("headerName", is("X-XSRF-TOKEN"))
            .header("Cache-Control", containsString("no-store"));

        assertNotNull(response.getCookie(CSRF_COOKIE));
    }

    @Test
    @DisplayName("Generate a secure HTTP-only CSRF cookie")
    void getCsrfToken_returnsSecureCookie() {
        // When
        Response response = given().get(BASE_URL + "/csrf");

        // Then
        response.then().statusCode(200).header("Set-Cookie", containsString(CSRF_COOKIE + "=")).header("Set-Cookie", containsString("HttpOnly")).header("Set-Cookie", containsString("Secure")).header("Set-Cookie", containsString("SameSite=None")).header("Set-Cookie", containsString("Path=/"));
    }

    @Test
    @DisplayName("Generate a CSRF token for authenticated users")
    void getCsrfToken_givenAuthenticatedUser_returns200() {
        // Given
        Response loginResponse = this.login(true);
        loginResponse.then().statusCode(200);

        // When
        Response response = given().cookies(loginResponse.getCookies()).get(BASE_URL + "/csrf");

        // Then
        response.then().statusCode(200).body("token", not(emptyOrNullString()))
            .body("headerName", is("X-XSRF-TOKEN"));
    }

    /* CSRF Protection */

    @Test
    @DisplayName("Reject login requests without a CSRF token")
    void loginUser_givenMissingCsrfToken_returns403() {
        // Given
        Map<String, String> body = Map.of("username", "armiiin", "password", "eras1325");

        // When
        Response response = given().contentType(ContentType.JSON).body(body).post(BASE_URL + "/login");

        // Then
        response.then().statusCode(403);
    }

    @Test
    @DisplayName("Reject registration requests without a CSRF token")
    void registerUser_givenMissingCsrfToken_returns403() {
        // Given
        Map<String, String> body = Map.of("username", "test", "email", "test@gmail.com", "password", "test1234");

        // When
        Response response = given().contentType(ContentType.JSON).body(body).post(BASE_URL + "/register");

        // Then
        response.then().statusCode(403);
    }

    @Test
    @DisplayName("Reject logout requests without a CSRF token")
    void logoutUser_givenMissingCsrfToken_returns403() {
        // Given
        Response loginResponse = this.login(true);
        loginResponse.then().statusCode(200);

        // When
        Response response = given().cookies(loginResponse.getCookies()).post(BASE_URL + "/logout");

        // Then
        response.then().statusCode(403);
    }

    @Test
    @DisplayName("Reject login when the password is incorrect")
    void loginUser_givenInvalidPassword_returns409() {
        // Given
        Map<String, String> body = Map.of(
            "username", username,
            "password", "wrongPassword"
        );

        // When
        Response response = csrfRequest(new HashMap<>())
            .contentType(ContentType.JSON)
            .body(body)
            .post(BASE_URL + "/login");

        // Then
        response.then()
            .statusCode(409)
            .body("status", is("FAILURE"))
            .body("message", is("Username or password not valid"));
    }

    @Test
    @DisplayName("Reject requests containing a CSRF header but no CSRF cookie")
    void loginUser_givenMissingCsrfCookie_returns403() {
        // Given
        Response csrfResponse = given().get(BASE_URL + "/csrf");
        csrfResponse.then().statusCode(200);

        String token = csrfResponse.jsonPath().getString("token");

        Map<String, String> body = Map.of("username", "armiiin", "password", "eras1325");

        // When
        Response response = given().header("X-XSRF-TOKEN", token).contentType(ContentType.JSON).body(body).post(BASE_URL + "/login");

        // Then
        response.then().statusCode(403);
    }
}
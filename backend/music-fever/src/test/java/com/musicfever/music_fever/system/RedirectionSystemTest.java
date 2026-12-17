package com.musicfever.music_fever.system;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.StaleElementReferenceException;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

public class RedirectionSystemTest {

    private static final String BASE_URL = "http://localhost:4200";
    private static final String PASSWORD = "TestPassword123!";
    private static final String INVALID_PASSWORD = "WrongPassword123!";
    private static final String INVALID_CODE = "!!!!!!";
    private static final String INVALID_ID = "999999999";
    private static final String ADMIN_USERNAME = "faq-test-admin";
    private static final String ADMIN_EMAIL = "faq-test-admin@example.com";
    private static final String ADMIN_PASSWORD = "FaqTest123!";

    protected WebDriver driver;
    protected WebDriverWait wait;

    @BeforeEach
    void setUpTest() {
        ChromeOptions chromeOptions = new ChromeOptions();
        chromeOptions.addArguments("--disable-notifications");
        chromeOptions.addArguments("--headless=new");
        chromeOptions.addArguments("--window-size=1920,1080");
        chromeOptions.setAcceptInsecureCerts(true);

        driver = new ChromeDriver(chromeOptions);
        driver.get(BASE_URL);

        wait = new WebDriverWait(driver, Duration.ofSeconds(30));
        wait.ignoring(StaleElementReferenceException.class);
    }

    @AfterEach
    void closeTest() {
        if (driver != null) {
            driver.quit();
        }
    }

    // Test helpers
    private String generateUsername() {
        return "test_" + UUID.randomUUID().toString()
                .replace("-", "").substring(0, 20);
    }

    private void fillRegisterForm(String username, String email) {
        wait.until(ExpectedConditions.visibilityOfElementLocated(
                By.id("register-form")));

        driver.findElement(By.id("username-input")).sendKeys(username);
        driver.findElement(By.id("email-input")).sendKeys(email);

        List<WebElement> passwordInputs = driver.findElements(By.id("password-input"));

        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }
    }

    private void submitRegisterForm() {
        wait.until(ExpectedConditions.elementToBeClickable(By.id("register-button"))).click();
    }

    private void register(String username, String email) {
        driver.get(BASE_URL + "/register");

        fillRegisterForm(username, email);
        submitRegisterForm();

        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        checkAuthenticatedUser(username);
    }

    private void fillLoginForm(String email, String password) {
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("login-form")));
        driver.findElement(By.id("email-input")).sendKeys(email);
        driver.findElement(By.id("password-input")).sendKeys(password);
    }

    private void submitLoginForm() {
        wait.until(ExpectedConditions.elementToBeClickable(By.id("login-button"))).click();
    }

    private void checkAuthenticatedUser(String username) {
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.cssSelector("#user-layout #username"), username));
        assertThat(driver.findElement(By.cssSelector("#user-layout #username")).getText()).contains(username);
    }

    private void checkUnauthenticatedUser() {
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("auth-links")));
        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.id("user-info")));

        assertThat(driver.findElement(By.id("auth-links")).getText()).contains("Log In", "Register");
        assertThat(driver.findElements(By.id("username"))).isEmpty();
    }

    private void logout() {
        driver.get(BASE_URL + "/profile");

        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector(".logout-btn"))).click();
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        checkUnauthenticatedUser();
    }

    private void checkLoginRedirection(String returnUrl) {
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("login-form")));

        URI loginUri = URI.create(driver.getCurrentUrl());

        String query = URLDecoder.decode(loginUri.getRawQuery(), StandardCharsets.UTF_8);

        assertThat(loginUri.getPath()).isEqualTo("/login");
        assertThat(query).isEqualTo("returnUrl=" + returnUrl);

        assertThat(driver.findElement(By.id("subtitle")).getText()).isEqualTo("Sign in to continue");
    }

    private String getAuthenticationError() {
        return wait.until(d -> {
            WebElement error = d.findElement(By.className("login-error"));
            String message = error.getText();

            return error.isDisplayed() && !message.isBlank() ? message : null;
        });
    }

    private void checkErrorPage(String errorNumber, String errorName) {
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/error?error=" + errorNumber));

        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.id("error-number"), errorNumber));

        assertThat(driver.findElement(By.id("error-number")).getText()).isEqualTo(errorNumber);
        assertThat(driver.findElement(By.id("error-name")).getText()).isEqualTo(errorName);
        assertThat(driver.findElement(By.id("error-song")).getText()).isNotBlank();
        assertThat(driver.findElement(By.id("error-artist")).getText()).isNotBlank();
        assertThat(driver.findElement(By.className("description")).getText()).isNotBlank();
    }

    private void openJoinRoom() {
        driver.get(BASE_URL + "/rooms");

        wait.until(ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(@class, 'btn-room-selector')"
                        + " and contains(., 'Join Room')]"))).click();

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".room-selector")));
    }

    /* Authentication redirections */

    @Test
    @Tag("system")
    @DisplayName("Should redirect an unauthenticated user from Profile to Login")
    void redirectToLoginWhenAccessingProfileWithoutAuthentication() {
        // Given
        checkUnauthenticatedUser();

        // When
        driver.get(BASE_URL + "/profile");

        // Then
        checkLoginRedirection("/profile");
        assertThat(driver.findElements(By.cssSelector(".profile-info"))).isEmpty();
    }

    @Test
    @Tag("system")
    @DisplayName("Should return to Profile after successful authentication")
    void returnToProfileAfterLogin() {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(username, email);
        logout();

        driver.get(BASE_URL + "/profile");

        checkLoginRedirection("/profile");

        // When
        fillLoginForm(email, PASSWORD);
        submitLoginForm();

        // Then
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/profile"));
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".profile-info")));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/profile");

        checkAuthenticatedUser(username);
        assertThat(driver.findElements(By.id("login-form"))).isEmpty();
    }

    /* Global error redirections */

    @ParameterizedTest(name = "Should display the 404 page for a non-existing {0}")
    @Tag("system")
    @ValueSource(strings = {"artist", "album"})
    void accessNonExistingResource(String resource) {
        // Given
        checkUnauthenticatedUser();

        // When
        driver.get(BASE_URL + "/" + resource + "/" + INVALID_ID);

        // Then
        checkErrorPage("404", "Page Not Found");

        assertThat(driver.findElement(By.id("error-song")).getText())
            .isEqualTo("I still haven't found what I'm looking for");

        assertThat(driver.findElement(By.id("error-artist")).getText()).isEqualTo("— U2");
    }

    @ParameterizedTest(name = "{0}")
    @Tag("system")
    @CsvSource({
        "Should remain on Login when the user does not exist, false",
        "Should remain on Login when the password is incorrect, true"
    })
    void loginWithInvalidCredentials(String testName, boolean existingUser) {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        if (existingUser) {
            register(username, email);
            logout();
        }

        driver.get(BASE_URL + "/login");

        // When
        fillLoginForm(email, existingUser ? INVALID_PASSWORD : PASSWORD);
        submitLoginForm();

        // Then
        String errorMessage = getAuthenticationError();

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/login");
        assertThat(errorMessage).isEqualTo("Invalid email or password");
        assertThat(driver.findElement(By.id("login-form")).isDisplayed()).isTrue();

        wait.until(ExpectedConditions.elementToBeClickable(By.id("login-button")));

        assertThat(driver.findElements(By.id("error-number"))).isEmpty();

        // Verify that no authenticated session was created
        driver.get(BASE_URL + "/home");

        checkUnauthenticatedUser();
    }

    @ParameterizedTest(name = "{0}")
    @Tag("system")
    @CsvSource({
        "Should remain on Register when the username already exists, true",
        "Should remain on Register when the email already exists, false"
    })
    void registerWithDuplicatedUser(String testName, boolean duplicatedUsername) {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(username, email);
        logout();

        String newUsername = generateUsername();

        driver.get(BASE_URL + "/register");

        // When
        fillRegisterForm(
            duplicatedUsername ? username : newUsername,
            duplicatedUsername ? newUsername + "@example.com" : email
        );

        submitRegisterForm();

        // Then
        String errorMessage = getAuthenticationError();

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/register");

        assertThat(errorMessage).isEqualTo(
            duplicatedUsername
                ? "This username already exists"
                : "This email already exists");

        assertThat(driver.findElement(By.id("register-form")).isDisplayed()).isTrue();

        wait.until(ExpectedConditions.elementToBeClickable(By.id("register-button")));

        assertThat(driver.findElements(By.id("error-number"))).isEmpty();

        // Verify that no authenticated session was created
        driver.get(BASE_URL + "/home");

        checkUnauthenticatedUser();
    }

    @Test
    @Tag("system")
    @DisplayName("Should display a local validation error for an invalid room code")
    void joinRoomWithInvalidCode() {
        // Given
        openJoinRoom();

        WebElement codeInput = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".room-selector input[maxlength='6']")));

        WebElement joinButton = driver.findElement(
            By.xpath("//div[contains(@class, 'room-selector')]" + "//button[contains(., 'Join Room')]"));

        assertThat(joinButton.isEnabled()).isFalse();

        // Check the minimum code length
        codeInput.sendKeys("123");

        assertThat(joinButton.isEnabled()).isFalse();

        // When
        codeInput.clear();
        codeInput.sendKeys(INVALID_CODE);

        wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//div[contains(@class, 'room-selector')]" + "//button[contains(., 'Join Room')]"))).click();

        // Then
        WebElement error = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.xpath("//mat-error[normalize-space(.)=" + "'Invalid room code']")));

        assertThat(error.getText()).isEqualTo("Invalid room code");

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/rooms");

        assertThat(driver.findElements(By.id("error-number"))).isEmpty();

        assertThat(driver.findElements(By.tagName("app-overview"))).isEmpty();

        assertThat(driver.findElement(
            By.cssSelector(".room-selector input[maxlength='6']"))
            .getAttribute("value"))
            .isEqualTo(INVALID_CODE);
    }

    @Test
    @Tag("system")
    @DisplayName("Should return to Home from an error page")
    void returnToHomeFromErrorPage() {
        // Given
        driver.get(BASE_URL + "/error?error=404");

        checkErrorPage("404", "Page Not Found");

        // When
        wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//button[contains(., 'Back to home')]"))).click();

        // Then
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/home");

        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.id("error-number")));

        checkUnauthenticatedUser();
    }

    @Test
    @Tag("system")
    @DisplayName("Should redirect an administrator from Profile to Admin Portal")
    void redirectAdminFromProfileToAdminPortal() {
        // Given
        driver.get(BASE_URL + "/login");

        fillLoginForm(ADMIN_EMAIL, ADMIN_PASSWORD);
        submitLoginForm();

        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));
        checkAuthenticatedUser(ADMIN_USERNAME);

        // When
        driver.get(BASE_URL + "/profile");

        // Then
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/admin-portal"));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/admin-portal");

        checkAuthenticatedUser(ADMIN_USERNAME);
    }

    @Test
    @Tag("system")
    @DisplayName("Should redirect a non-admin user from Admin Portal to Profile")
    void redirectNonAdminFromAdminPortalToProfile() {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(username, email);

        // When
        driver.get(BASE_URL + "/admin-portal");

        // Then
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/profile"));
        wait.until(ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector(".profile-info")));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/profile");

        checkAuthenticatedUser(username);
    }
}
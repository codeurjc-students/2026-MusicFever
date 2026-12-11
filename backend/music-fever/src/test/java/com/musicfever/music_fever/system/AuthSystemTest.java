package com.musicfever.music_fever.system;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

public class AuthSystemTest {
    private static final String BASE_URL = "http://localhost:4200";
    private static final String PASSWORD = "TestPassword123!";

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
    }

    @AfterEach
    void closeTest() {
        if (driver != null) {
            driver.quit();
        }
    }

    // Test helpers

    private String generateUsername() {
        return "test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    }

    private void register(String username, String email) {
        driver.get(BASE_URL + "/register");

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("username-input"))).sendKeys(username);
        driver.findElement(By.id("email-input")).sendKeys(email);

        List<WebElement> passwordInputs = driver.findElements(By.id("password-input"));

        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }

        wait.until(ExpectedConditions.elementToBeClickable(By.id("register-button"))).click();

        checkAuthenticatedUser(username);
    }

    private void login(String userIdentification, boolean usernameMode) {
        driver.get(BASE_URL + "/login");

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("title")));

        WebElement identificationInput;

        if (usernameMode) {
            wait.until(ExpectedConditions.elementToBeClickable(By.id("mode-link"))).click();

            identificationInput = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("username-input")));
        } else {
            identificationInput = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("email-input")));
        }

        identificationInput.sendKeys(userIdentification);

        driver.findElement(By.id("password-input")).sendKeys(PASSWORD);

        wait.until(ExpectedConditions.elementToBeClickable(By.id("login-button"))).click();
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

        wait.until(ExpectedConditions.not(ExpectedConditions.urlToBe(BASE_URL + "/profile")));
        checkUnauthenticatedUser();
    }

    private void checkAuthenticatedUser(String username) {
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("user-layout")));

        WebElement usernameElement = wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("#user-layout #username")));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/home");
        assertThat(usernameElement.getText()).contains(username);
    }

    /* Registration */

    @Test
    @Tag("system")
    @DisplayName("Should register a new user and authenticate automatically")
    void registerUser() {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        // When
        register(username, email);

        // Then
        checkAuthenticatedUser(username);

        List<WebElement> titles = driver.findElements(By.tagName("h1"));

        assertThat(titles.get(1).getText()).contains(username);
    }

    /* Login */

    @ParameterizedTest(name = "{0}")
    @Tag("system")
    @CsvSource({
        "Should log in with email and log out, false",
        "Should log in with username and log out, true"
    })
    void loginUser(String testName, boolean usernameMode) {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(username, email);
        logout();

        String userIdentification = usernameMode ? username : email;

        // When
        login(userIdentification, usernameMode);

        // Then
        checkAuthenticatedUser(username);

        logout();

        checkUnauthenticatedUser();
    }

    /* Logout */

    @Test
    @Tag("system")
    @DisplayName("Should terminate the authenticated session after logout")
    void logoutUser() {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(username, email);

        // When
        logout();

        driver.get(BASE_URL + "/home");

        // Then
        checkUnauthenticatedUser();

        driver.navigate().refresh();

        checkUnauthenticatedUser();
    }

    /* Session persistence */

    @Test
    @Tag("system")
    @DisplayName("Should preserve the authenticated session after refreshing the page")
    void preserveSessionAfterRefresh() {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(username, email);

        // When
        driver.navigate().refresh();

        // Then
        checkAuthenticatedUser(username);
    }

    @Test
    @Tag("system")
    @DisplayName("Should preserve the authenticated session after navigating between pages")
    void preserveSessionAfterNavigation() {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(username, email);

        // When
        driver.get(BASE_URL + "/profile");

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".profile-info")));

        driver.get(BASE_URL + "/home");

        // Then
        checkAuthenticatedUser(username);
    }

    @Test
    @Tag("system")
    @DisplayName("Should allow the user to authenticate again after logout")
    void authenticateAgainAfterLogout() {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(username, email);
        logout();

        // When
        login(email, false);

        // Then
        checkAuthenticatedUser(username);

        driver.navigate().refresh();

        checkAuthenticatedUser(username);
    }

    /* Authentication navigation */

    @Test
    @Tag("system")
    @DisplayName("Should toggle between login and registration pages")
    void toggleBetweenLoginAndRegister() {
        // Given
        driver.get(BASE_URL + "/login");

        // When
        wait.until(ExpectedConditions.elementToBeClickable(By.id("toggle-link"))).click();

        // Then
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/register"));

        WebElement subtitle = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("subtitle")));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/register");
        assertThat(subtitle.getText().toLowerCase()).contains("register");

        // When
        wait.until(ExpectedConditions.elementToBeClickable(By.id("toggle-link"))).click();

        // Then
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/login"));

        subtitle = wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("subtitle")));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/login");
        assertThat(subtitle.getText().toLowerCase()).contains("sign in");
    }
}
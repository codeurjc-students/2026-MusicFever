package com.musicfever.music_fever.system;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertFalse;

import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import com.musicfever.music_fever.utils.FormatUtils;

public class UserSystemTest {
    private static final String BASE_URL = "http://localhost:4200";
    private static final String PASSWORD = "passTest123";

    protected WebDriver driver;
    protected WebDriverWait wait;

    private String username;
    private String email;
    private String newEmail;

    @BeforeEach
    void setUpTest() {
        String uniqueId = UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        username = "test_" + uniqueId;
        email = username + "@gmail.com";
        newEmail = "updated_" + uniqueId + "@gmail.com";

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

    // Private Methods

    private void register() {
        driver.get(BASE_URL + "/home");

        wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//div[@id='auth-links']//a[normalize-space(.)='Register']"))).click();

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("register-form")));

        driver.findElement(By.id("username-input")).sendKeys(username);
        driver.findElement(By.id("email-input")).sendKeys(email);

        List<WebElement> passwordInputs = driver.findElements(By.id("password-input"));

        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }

        wait.until(ExpectedConditions.elementToBeClickable(By.id("register-button"))).click();

        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        WebElement usernameElement = wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("#user-info #username")));

        assertEquals(username, usernameElement.getText());
    }

    private void goToProfile() {
        register();

        wait.until(ExpectedConditions.elementToBeClickable(By.id("user-info"))).click();

        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/profile"));
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.className("profile-info")));

        checkProfileTitle("Your Profile");
    }

    private void checkProfileTitle(String expectedTitle) {
        By title = By.cssSelector(".profile-container h4");

        wait.until(ExpectedConditions.textToBePresentInElementLocated(title, expectedTitle));

        assertEquals(expectedTitle, driver.findElement(title).getText());
    }

    private String getProfileField(String field) {
        WebElement element = wait.until(ExpectedConditions.visibilityOfElementLocated(By.xpath("//div[contains(@class, 'profile-info')]//dl[dt[normalize-space(.)='" + field + "']]/dd")));

        return element.getText();
    }

    private void checkProfileField(String field, String expectedValue) {
        By locator = By.xpath("//div[contains(@class, 'profile-info')]//dl[dt[normalize-space(.)='" + field + "']]/dd");

        wait.until(ExpectedConditions.textToBePresentInElementLocated(locator, expectedValue));

        assertEquals(expectedValue, getProfileField(field));
    }

    private void openProfileEditor() {
        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector(".profile-container button.purple-btn"))).click();

        checkProfileTitle("Edit Profile");
    }

    private WebElement getEmailInput() {
        return wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("input[type='email'][aria-label='Email']")));
    }

    private void changeEmail(String value) {
        WebElement emailInput = getEmailInput();

        emailInput.clear();
        emailInput.sendKeys(value);
    }

    private void saveChanges() {
        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("button.save-btn"))).click();

        checkProfileTitle("Your Profile");
    }

    private void discardChanges() {
        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("button.discard-btn"))).click();

        checkProfileTitle("Your Profile");
    }

    private void checkSpotifyDisconnected() {
        By status = By.cssSelector(".profile-info div.app-container");

        wait.until(ExpectedConditions.textToBePresentInElementLocated(status, "No music account connected"));

        assertEquals("No music account connected", driver.findElement(status).findElement(By.tagName("span")).getText());
    }

    private void clickProfileTab(String name) {
        wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//mat-tab-group[contains(@class, 'profile-tabs')]/mat-tab-header//*[@role='tab'][.//span[normalize-space(.)='" + name + "']]"))).click();
    }

    private void checkProfileTabSelected(String name) {
        By tab = By.xpath("//mat-tab-group[contains(@class, 'profile-tabs')]/mat-tab-header//*[@role='tab'][.//span[normalize-space(.)='" + name + "']]");

        wait.until(ExpectedConditions.attributeToBe(tab, "aria-selected", "true"));

        assertEquals("true", driver.findElement(tab).getDomAttribute("aria-selected"));
    }

    private void checkProfilePicture(String expectedSrc) {
        By profilePicture = By.cssSelector(".profile-info img#profile-picture");
        By sideHeaderPicture = By.cssSelector("app-side-header img#profile-picture");

        wait.until(ExpectedConditions.attributeToBe(profilePicture, "src", expectedSrc));
        wait.until(ExpectedConditions.attributeToBe(sideHeaderPicture, "src", expectedSrc));

        assertEquals(expectedSrc, driver.findElement(profilePicture).getDomAttribute("src"));
        assertEquals(expectedSrc, driver.findElement(sideHeaderPicture).getDomAttribute("src"));
    }

    // Tests

    @Test
    @Tag("system")
    void checkUserProfile() {
        goToProfile();

        // Check the user information
        checkProfileTitle("Your Profile");

        checkProfileField("Username", username);
        checkProfileField("Email", email);
        checkProfileField("Member since", FormatUtils.formatDate(LocalDate.now()));

        // Check the default profile picture
        WebElement profilePicture = driver.findElement(By.cssSelector(".profile-info img#profile-picture"));

        assertTrue(profilePicture.getDomAttribute("src").contains("image_not_found.png"));

        // Check the initial Spotify status
        checkSpotifyDisconnected();

        // The connection button is only displayed in edit mode
        assertTrue(driver.findElements(By.id("clickable")).isEmpty());
    }

    @Test
    @Tag("system")
    void profileNavigationTest() {
        goToProfile();

        // Open My Rooms
        clickProfileTab("My Rooms");

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.className("profile-room-filter")));

        checkProfileTabSelected("My Rooms");

        // A newly registered user has no rooms
        WebElement emptyRooms = wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".mat-mdc-tab-body-active .empty-rooms .title")));

        assertEquals("No rooms yet!", emptyRooms.getText());

        // Return to Profile
        clickProfileTab("Profile");

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.className("profile-container")));

        checkProfileTabSelected("Profile");

        // Navigate to Analytics
        WebElement analyticsButton = wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//mat-tab-group[contains(@class, 'profile-tabs')]//*[contains(@class, 'mat-mdc-tab-body-active')]//button[contains(., 'Go to Analytics')]")));
        analyticsButton.click();
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/stats"));
        assertEquals(BASE_URL + "/stats", driver.getCurrentUrl());
    }

    @Test
    @Tag("system")
    void editProfileTest_wellDisplayed() {
        goToProfile();

        checkSpotifyDisconnected();

        // Open the profile editor
        openProfileEditor();

        WebElement emailInput = getEmailInput();

        assertEquals(email, emailInput.getDomProperty("value"));

        // Username remains unchanged
        checkProfileField("Username", username);

        // Check the available editing actions
        assertTrue(driver.findElement(By.cssSelector("button.save-btn")).isEnabled());
        assertTrue(driver.findElement(By.cssSelector("button.discard-btn")).isDisplayed());
        assertTrue(driver.findElement(By.cssSelector("button.photo-btn")).isDisplayed());

        // Logout is not available while editing
        assertTrue(driver.findElements(By.cssSelector("button.logout-btn")).isEmpty());

        // Check the Spotify connection option
        WebElement spotifyOption = wait.until(ExpectedConditions.elementToBeClickable(By.id("clickable")));

        assertEquals("Spotify", spotifyOption.getText());
        assertTrue(spotifyOption.isEnabled());

        assertTrue(driver.findElement(By.className("profile-info")).getText().contains("Link your account"));

        // Return to the normal profile view
        discardChanges();

        assertTrue(driver.findElements(By.id("clickable")).isEmpty());
    }

    @Test
    @Tag("system")
    void editProfileTest_updateEmail() {
        goToProfile();

        // Update the email address
        openProfileEditor();

        changeEmail(newEmail);

        saveChanges();

        // Check the updated profile
        checkProfileField("Email", newEmail);
        checkProfileField("Username", username);

        // Verify that the change persists after refreshing
        driver.navigate().refresh();

        checkProfileTitle("Your Profile");
        checkProfileField("Email", newEmail);
        checkProfileField("Username", username);

        checkSpotifyDisconnected();
    }

    @Test
    @Tag("system")
    void editProfileTest_updatePicture() throws IOException {
        goToProfile();

        openProfileEditor();

        // Upload the test image
        WebElement photoInput = wait.until(ExpectedConditions.presenceOfElementLocated(By.cssSelector(".profile-info input[type='file']")));

        Path photoPath = Paths.get("src/test/resources/test_image.jpg").toAbsolutePath();

        photoInput.sendKeys(photoPath.toString());

        String expectedSrc = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(Files.readAllBytes(photoPath));

        // Check the image preview before saving
        wait.until(ExpectedConditions.attributeToBe(By.cssSelector(".profile-info img#profile-picture"), "src", expectedSrc));

        saveChanges();

        // Check the updated profile picture in both components
        checkProfilePicture(expectedSrc);

        // Verify that the image persists after refreshing
        driver.navigate().refresh();

        checkProfileTitle("Your Profile");
        checkProfilePicture(expectedSrc);

        checkProfileField("Username", username);
        checkProfileField("Email", email);
    }

    @Test
    @Tag("system")
    void editProfileTest_invalidEmail() {
        goToProfile();

        openProfileEditor();

        // Introduce an invalid email address
        changeEmail("invalid-email");

        By saveButton = By.cssSelector("button.save-btn");

        wait.until(d -> !d.findElement(saveButton).isEnabled());

        assertFalse(driver.findElement(saveButton).isEnabled());

        // Correct the email address
        changeEmail(newEmail);

        wait.until(ExpectedConditions.elementToBeClickable(saveButton));

        assertTrue(driver.findElement(saveButton).isEnabled());

        // Save the valid email address
        saveChanges();

        checkProfileField("Email", newEmail);
    }

    @Test
    @Tag("system")
    void editProfileTest_discardChanges() {
        goToProfile();

        openProfileEditor();

        // Modify the email without saving
        changeEmail(newEmail);

        discardChanges();

        // Check that the original information is preserved
        checkProfileField("Email", email);
        checkProfileField("Username", username);

        // Verify that the discarded changes were not persisted
        driver.navigate().refresh();

        checkProfileTitle("Your Profile");
        checkProfileField("Email", email);

        // Verify the email field when editing again
        openProfileEditor();

        assertEquals(email, getEmailInput().getDomProperty("value"));

        discardChanges();
    }

    @Test
    @Tag("system")
    void connectSpotifyTest() {
        goToProfile();

        // Check that no Spotify account is connected
        checkSpotifyDisconnected();

        openProfileEditor();

        WebElement connectButton = wait.until(ExpectedConditions.elementToBeClickable(By.id("clickable")));

        assertEquals("Spotify", connectButton.getText());

        // Start the Spotify authorization process
        connectButton.click();

        // Verify the redirection to the official Spotify authorization domain
        wait.until(d -> {
            URI uri = URI.create(d.getCurrentUrl());

            return "https".equals(uri.getScheme()) && "accounts.spotify.com".equals(uri.getHost());
        });

        URI currentUri = URI.create(driver.getCurrentUrl());

        assertEquals("https", currentUri.getScheme());
        assertEquals("accounts.spotify.com", currentUri.getHost());
    }

    @Test
    @Tag("system")
    void logoutTest() {
        goToProfile();

        // Log out
        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("button.logout-btn"))).click();

        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("auth-links")));
        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.id("user-info")));

        // Check the unauthenticated layout
        List<WebElement> authLinks = driver.findElements(By.cssSelector("app-side-header #auth-links > a"));

        assertEquals(2, authLinks.size());
        assertEquals("Log In", authLinks.get(0).getText());
        assertEquals("Register", authLinks.get(1).getText());

        assertTrue(driver.findElements(By.id("username")).isEmpty());

        // Verify that the session remains closed after refreshing
        driver.navigate().refresh();

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("auth-links")));
        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.id("user-info")));

        assertTrue(driver.findElements(By.id("username")).isEmpty());
    }
}
package com.musicfever.music_fever.system;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

import org.openqa.selenium.By;
import org.openqa.selenium.ElementNotInteractableException;
import org.openqa.selenium.StaleElementReferenceException;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

public class AdminSystemTest {
    private static final String BASE_URL = "http://localhost:4200";

    private static final String ADMIN_USERNAME = "faq-test-admin";
    private static final String ADMIN_EMAIL = "faq-test-admin@example.com";
    private static final String ADMIN_PASSWORD = "FaqTest123!";

    private static final String PASSWORD = "TestPassword123!";
    private static final String TRACK_SEARCH = "Blinding Lights";

    protected WebDriver driver;
    protected WebDriverWait wait;

    private final List<WebDriver> drivers = new ArrayList<>();

    private record TrackIdentity(String title, String album, String artists, String numberedTitle) {}
    private record ContactMessage(String username, String email, String category, String categoryLabel, String message) {}

    @BeforeEach
    void setUpTest() {
        driver = createDriver();
        wait = getWait(driver);
    }

    @AfterEach
    void closeTest() {
        for (WebDriver webDriver : drivers) {
            if (webDriver != null) {
                webDriver.quit();
            }
        }

        drivers.clear();
    }

    // Driver helpers
    private WebDriver createDriver() {
        ChromeOptions chromeOptions = new ChromeOptions();
        chromeOptions.addArguments("--disable-notifications");
        chromeOptions.addArguments("--headless=new");
        chromeOptions.addArguments("--window-size=1920,1080");
        chromeOptions.setAcceptInsecureCerts(true);

        WebDriver webDriver = new ChromeDriver(chromeOptions);

        drivers.add(webDriver);
        webDriver.get(BASE_URL);

        return webDriver;
    }

    private WebDriverWait getWait(WebDriver webDriver) {
        WebDriverWait userWait = new WebDriverWait(webDriver, Duration.ofSeconds(120));
        userWait.ignoring(StaleElementReferenceException.class);
        return userWait;
    }

    // Authentication helpers
    private String generateUsername() {
        return "test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    }

    private void checkAuthenticatedUser(WebDriver webDriver, String username) {
        getWait(webDriver).until(
            ExpectedConditions.textToBePresentInElementLocated(By.cssSelector("#user-layout #username"), username));

        assertThat(webDriver.findElement(By.cssSelector("#user-layout #username")).getText()).isEqualTo(username);
    }

    private void checkUnauthenticatedUser(WebDriver webDriver) {
        getWait(webDriver).until(
            ExpectedConditions.visibilityOfElementLocated(By.id("auth-links")));

        getWait(webDriver).until(
            ExpectedConditions.invisibilityOfElementLocated(By.id("user-info")));

        assertThat(webDriver.findElements(By.id("username"))).isEmpty();
    }

    private void register(WebDriver webDriver, String username) {
        WebDriverWait userWait = getWait(webDriver);

        webDriver.get(BASE_URL + "/register");

        userWait.until(ExpectedConditions.visibilityOfElementLocated(By.id("username-input"))).sendKeys(username);

        webDriver.findElement(By.id("email-input")).sendKeys(username + "@example.com");

        List<WebElement> passwordInputs = webDriver.findElements(By.id("password-input"));

        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }

        userWait.until(ExpectedConditions.elementToBeClickable(By.id("register-button"))).click();
        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        checkAuthenticatedUser(webDriver, username);
    }

    private void login(WebDriver webDriver, String username, String email, String password) {
        WebDriverWait userWait = getWait(webDriver);

        webDriver.get(BASE_URL + "/login");
        userWait.until(ExpectedConditions.visibilityOfElementLocated(By.id("email-input"))).sendKeys(email);

        webDriver.findElement(By.id("password-input")).sendKeys(password);
        userWait.until(ExpectedConditions.elementToBeClickable(By.id("login-button"))).click();
        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        checkAuthenticatedUser(webDriver, username);
    }

    private void loginAsAdmin(WebDriver webDriver) {
        login(webDriver, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD);
    }

    private void logout(WebDriver webDriver) {
        webDriver.get(BASE_URL + "/profile");

        getWait(webDriver).until(
            ExpectedConditions.elementToBeClickable(By.cssSelector("app-profile-info .logout-btn"))).click();

        getWait(webDriver).until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        checkUnauthenticatedUser(webDriver);
    }

    // Admin Portal helpers
    private void openAdminPortal() {
        driver.get(BASE_URL + "/admin-portal");
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/admin-portal"));
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("admin-tabs")));
    }

    private void openAdminTab(String tabId) {
        wait.until(d -> {
            WebElement tab = d.findElement(By.id(tabId));

            WebElement tabHeader = tab.findElement(By.xpath("./ancestor::*[@role='tab'][1]"));

            if ("true".equals(tabHeader.getDomAttribute("aria-selected"))) {
                return true;
            }

            try {
                tabHeader.click();
                return true;
            } catch (ElementNotInteractableException e) {
                return false;
            }
        });

        wait.until(d -> {
            WebElement tab = d.findElement(By.id(tabId));
            WebElement tabHeader = tab.findElement(By.xpath("./ancestor::*[@role='tab'][1]"));

            return "true".equals(tabHeader.getDomAttribute("aria-selected"));
        });
    }

    private void checkActiveTabContent(String selector) {
        wait.until(ExpectedConditions.visibilityOfElementLocated(
            By.cssSelector("#admin-tabs .mat-mdc-tab-body-active " + selector)));
    }

    private Map<String, Integer> readOverview(String cardSelector) {
        return wait.until(d -> {
            List<WebElement> cards = d.findElements(By.cssSelector(cardSelector));

            if (cards.size() != 4) {
                return null;
            }

            Map<String, Integer> values = new HashMap<>();

            for (WebElement card : cards) {
                String label = card.findElement(By.className("overview-label")).getText();
                String value = card.findElement(By.className("overview-value")).getText();

                if (label.isBlank() || !value.matches("\\d+")) {
                    return null;
                }

                values.put(label, Integer.parseInt(value));
            }

            return values;
        });
    }

    private String getProfileDetail(String expectedLabel) {
        return wait.until(d -> {
            List<WebElement> details = d.findElements(By.cssSelector("app-profile-info dl.info-dt"));

            for (WebElement detail : details) {
                String label = detail.findElement(By.tagName("dt")).getText();

                if (label.equals(expectedLabel)) {
                    String value = detail.findElement(By.tagName("dd")).getText();

                    return value.isBlank() ? null : value;
                }
            }

            return null;
        });
    }

    // Track search helpers
    private TrackIdentity getTrackIdentity(WebElement card) {
        String numberedTitle = card.findElement(
            By.id("main-name")).getText().replaceAll("\\s+", " ").trim();

        String title = numberedTitle.replaceFirst("^\\d+\\.\\s*", "").trim();

        List<WebElement> secondaryTexts = card.findElements(By.className("secondary-text"));

        String album = secondaryTexts.get(0).getText().trim();
        String artists = secondaryTexts.get(2).getText().trim();

        return new TrackIdentity(title, album, artists, numberedTitle);
    }

    private WebElement findTrackCard(WebDriver webDriver, String containerSelector, TrackIdentity track) {
        List<WebElement> cards = webDriver.findElements(By.cssSelector(containerSelector + " app-track-card"));

        for (WebElement card : cards) {
            if (getTrackIdentity(card).equals(track)) {
                return card;
            }
        }

        return null;
    }

    private void search(String query) {
        String encodedQuery = URLEncoder.encode(query, StandardCharsets.UTF_8);

        driver.get(BASE_URL + "/search?search=" + encodedQuery);

        wait.until(d -> {
            List<WebElement> results = d.findElements(By.id("results"));

            if (results.isEmpty()) {
                return false;
            }

            return results.get(0).getText().matches("\\d+ results");
        });
    }

    private TrackIdentity loadTrackFromSearch() {
        search(TRACK_SEARCH);

        // Expand the search if no matching tracks are stored locally
        if (findTrackByTitle(TRACK_SEARCH) == null) {
            wait.until(ExpectedConditions.elementToBeClickable(By.id("forceExternal"))).click();
            wait.until(d -> findTrackByTitle(TRACK_SEARCH) != null);
        }

        WebElement trackCard = wait.until(d -> findTrackByTitle(TRACK_SEARCH));

        return getTrackIdentity(trackCard);
    }

    private WebElement findTrackByTitle(String title) {
        List<WebElement> cards = driver.findElements(By.cssSelector("app-search .scroll-content app-track-card"));

        for (WebElement card : cards) {
            if (getTrackIdentity(card).title().equalsIgnoreCase(title)) {
                return card;
            }
        }

        return null;
    }

    private void checkTrackInSearch(TrackIdentity track, boolean expectedPresent) {
        search(track.title());

        if (expectedPresent) {
            wait.until(d -> findTrackCard(d, "app-search .scroll-content", track) != null);
        }

        WebElement card = findTrackCard(driver, "app-search .scroll-content", track);

        if (expectedPresent) {
            assertThat(card).isNotNull();
            assertThat(card.isDisplayed()).isTrue();
        } else {
            assertThat(card).isNull();
        }
    }

    // Track moderation helpers
    private void openTrackModeration() {
        openAdminPortal();
        openAdminTab("admin-tracks-tab");
        checkActiveTabContent("app-track-moderation");
    }

    private void searchModerationTrack(String title) {
        WebElement input = wait.until(
            ExpectedConditions.elementToBeClickable(By.cssSelector("app-track-moderation #search-input")));

        input.clear();
        input.sendKeys(title);

        wait.until(ExpectedConditions.elementToBeClickable(
            By.cssSelector("app-track-moderation #submit-search"))).click();
    }

    private void selectModerationFilter(String filterId) {
        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("#" + filterId + " button"))).click();
    }

    private WebElement getModerationTrack(TrackIdentity track, boolean blocked) {
        String expectedStatus = blocked ? "Blocked" : "Available";

        return wait.until(d -> {
            WebElement card = findTrackCard(d, "app-track-moderation .scroll-content", track);

            if (card == null || !card.isDisplayed()) {
                return null;
            }

            String status = card.findElement(By.className("track-status")).getText();

            return status.equals(expectedStatus) ? card : null;
        });
    }

    private void checkModerationTrack(TrackIdentity track, boolean blocked) {
        WebElement card = getModerationTrack(track, blocked);

        WebElement status = card.findElement(By.className("track-status"));

        assertThat(status.getText()).isEqualTo(blocked ? "Blocked" : "Available");
        assertThat(status.getDomAttribute("class")).contains(blocked ? "blocked" : "available");

        WebElement button = card.findElement(By.className("moderation-button"));

        assertThat(button.getDomAttribute("class")).contains(blocked ? "unblock-button" : "block-button");
        assertThat(button.findElement(By.tagName("mat-icon")).getText()).isEqualTo(blocked ? "lock_open" : "block");
        assertThat(button.getText()).endsWith(blocked ? "Unblock" : "Block");
    }

    private void changeTrackStatus(TrackIdentity track, boolean currentlyBlocked) {
        wait.until(d -> {
            WebElement card = findTrackCard(d, "app-track-moderation .scroll-content", track);

            if (card == null) {
                return false;
            }

            List<WebElement> buttons = card.findElements(By.className(currentlyBlocked ? "unblock-button" : "block-button"));

            if (buttons.isEmpty() || !buttons.get(0).isEnabled()) {
                return false;
            }

            try {
                buttons.get(0).click();
                return true;
            } catch (ElementNotInteractableException e) {
                return false;
            }
        });
    }

    // Contact form helpers
    private void sendContactMessage(WebDriver webDriver, ContactMessage contactMessage, boolean registered) {
        WebDriverWait userWait = getWait(webDriver);

        userWait.until(ExpectedConditions.elementToBeClickable(By.id("contact-us-link"))).click();
        userWait.until(ExpectedConditions.visibilityOfElementLocated(By.className("contact-container")));

        WebElement emailInput = webDriver.findElement(By.id("contact-email"));
        WebElement sendButton = webDriver.findElement(By.id("contact-send-button"));

        assertThat(sendButton.isEnabled()).isFalse();

        if (registered) {
            assertThat(emailInput.isEnabled()).isFalse();
            assertThat(emailInput.getDomProperty("value")).isEqualTo(contactMessage.email());
        } else {
            assertThat(emailInput.isEnabled()).isTrue();
            emailInput.sendKeys(contactMessage.email());
        }

        // Select the message category
        userWait.until(ExpectedConditions.elementToBeClickable(By.id("contact-category"))).click();
        userWait.until(ExpectedConditions.elementToBeClickable(By.id("contact-category-" + contactMessage.category()))).click();

        // Fill in the message
        webDriver.findElement(By.id("contact-message")).sendKeys(contactMessage.message());

        userWait.until(ExpectedConditions.elementToBeClickable(By.id("contact-send-button"))).click();

        // Verify successful submission
        userWait.until(ExpectedConditions.invisibilityOfElementLocated(By.className("contact-container")));

        userWait.until(d -> d.findElements(
            By.tagName("mat-snack-bar-container")).stream().anyMatch(
                element -> element.getText().contains("Message sent successfully!")
            )
        );
    }

    // Inbox helpers

    private void openInbox() {
        openAdminPortal();
        openAdminTab("admin-inbox-tab");
        checkActiveTabContent(".inbox-container");
    }

    private WebElement findInboxCard(WebDriver webDriver, ContactMessage message) {
        List<WebElement> cards = webDriver.findElements(By.cssSelector(".inbox-container app-inbox-card"));

        for (WebElement card : cards) {
            String content = card.findElement(By.className("inbox-message")).getText();
            String email = card.findElement(By.className("secondary-text")).getText();

            if (content.equals(message.message()) && email.equals(message.email())) {
                return card;
            }
        }

        return null;
    }

    private WebElement getInboxCard(ContactMessage message, boolean read, String status) {
        return wait.until(d -> {
            WebElement card = findInboxCard(d, message);

            if (card == null) {
                return null;
            }

            boolean unread = !card.findElements(By.cssSelector(".inbox-display.unread")).isEmpty();

            String currentStatus = card.findElement(By.className("inbox-status")).getText();

            return unread == !read && currentStatus.equals(status) ? card : null;
        });
    }

    private void checkInboxCard(ContactMessage message, boolean read, String status) {
        WebElement card = getInboxCard(message, read, status);

        assertThat(card.findElement(By.id("main-name")).getText()).isEqualTo(message.username());
        assertThat(card.findElement(By.className("secondary-text")).getText()).isEqualTo(message.email());
        assertThat(card.findElement(By.className("inbox-category")).getText()).isEqualTo(message.categoryLabel());
        assertThat(card.findElement(By.className("inbox-message")).getText()).isEqualTo(message.message());
        assertThat(card.findElement(By.className("inbox-date")).getText()).isNotBlank();
        assertThat(card.findElement(By.className("inbox-status")).getText()).isEqualTo(status);
        assertThat(card.findElement(By.className("inbox-status")).getDomAttribute("class")).contains(status.toLowerCase());
        assertThat(card.findElements(By.className("unread-dot"))).hasSize(read ? 0 : 1);
        assertThat(card.findElement(By.cssSelector(".inbox-icon mat-icon")).getText())
            .isEqualTo(read ? "drafts" : "mail_outline");
    }

    private void openInboxMessage(ContactMessage message, boolean read, String status) {
        WebElement card = getInboxCard(message, read, status);

        wait.until(ExpectedConditions.elementToBeClickable(card.findElement(
            By.className("inbox-open-button")
        ))).click();

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.tagName("app-inbox-dialog")));
    }

    private String getInboxDetail(String expectedLabel) {
        WebElement dialog = driver.findElement(By.tagName("app-inbox-dialog"));

        List<WebElement> details = dialog.findElements(By.cssSelector(".message-details .detail"));

        for (WebElement detail : details) {
            String label = detail.findElement(By.className("detail-label")).getText();

            if (label.equals(expectedLabel)) {
                List<WebElement> spans = detail.findElements(By.tagName("span"));

                return spans.get(1).getText();
            }
        }

        throw new AssertionError("Inbox detail not found: " + expectedLabel);
    }

    private void checkInboxDialog(ContactMessage message, boolean read, String status) {

        WebElement dialog = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.tagName("app-inbox-dialog")));

        assertThat(dialog.findElement(By.className("title")).getText()).isEqualTo("Inbox Message");
        assertThat(dialog.findElement(By.className("category")).getText()).isEqualTo(message.categoryLabel());
        assertThat(getInboxDetail("Username")).isEqualTo(message.username());
        assertThat(getInboxDetail("Email")).isEqualTo(message.email());
        assertThat(getInboxDetail("Received")).isNotBlank();
        assertThat(dialog.findElement(By.className("message-status")).getText()).isEqualTo(status);
        assertThat(dialog.findElement(By.className("read-status")).getText()).isEqualTo(read ? "· Read" : "· Unread");
        assertThat(dialog.findElement(
            By.cssSelector(".message-content .description")).getText().trim()).isEqualTo(message.message());

        assertThat(dialog.findElements(By.id("inbox-read-button"))).hasSize(read ? 0 : 1);

        assertThat(dialog.findElements(By.id("inbox-resolve-button"))).hasSize(status.equals("Resolved") ? 0 : 1);
    }

    private void clickInboxDialogAction(String buttonId) {
        wait.until(ExpectedConditions.elementToBeClickable(By.id(buttonId))).click();
        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.tagName("app-inbox-dialog")));
    }

    private void selectInboxFilter(String filterId) {
        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("#" + filterId + " button"))).click();
    }

    private void manageMessage(ContactMessage message) {
        // Check the initial unread message
        checkInboxCard(message, false, "New");

        openInboxMessage(message, false, "New");
        checkInboxDialog(message, false, "New");

        // Mark the message as read
        clickInboxDialogAction("inbox-read-button");

        checkInboxCard(message, true, "New");

        // Reopen the message and verify the read status
        openInboxMessage(message, true, "New");
        checkInboxDialog(message, true, "New");

        // Mark the message as resolved
        clickInboxDialogAction("inbox-resolve-button");

        checkInboxCard(message, true, "Resolved");

        // Reopen the message and verify the final status
        openInboxMessage(message, true, "Resolved");
        checkInboxDialog(message, true, "Resolved");

        clickInboxDialogAction("inbox-close-button");
    }

    // User management helpers

    private void openUsers() {
        openAdminPortal();
        openAdminTab("admin-users-tab");

        checkActiveTabContent(".overview-container");
        checkActiveTabContent(".users-container");
    }

    private void searchUser(String query) {
        WebElement input = wait.until(
            ExpectedConditions.elementToBeClickable(By.id("user-search-input")));

        input.clear();

        if (!query.isEmpty()) {
            input.sendKeys(query);
        }
    }

    private void selectUserRole(String optionId) {
        wait.until(ExpectedConditions.elementToBeClickable(By.id("user-role-filter"))).click();
        wait.until(ExpectedConditions.elementToBeClickable(By.id(optionId))).click();
    }

    private WebElement findUserCard(WebDriver webDriver, String username) {
        List<WebElement> cards = webDriver.findElements(By.cssSelector(".users-container app-user-card"));

        for (WebElement card : cards) {
            String currentUsername = card.findElement(By.id("main-name")).getText();

            if (currentUsername.equals(username)) {
                return card;
            }
        }

        return null;
    }

    private WebElement getUserCard(String username, String role) {
        return wait.until(d -> {
            WebElement card = findUserCard(d, username);

            if (card == null) {
                return null;
            }

            String currentRole = card.findElement(By.className("role-label")).getText();

            return currentRole.equals(role) ? card : null;
        });
    }

    private void checkUserCard(String username, String email, String role) {
        WebElement card = getUserCard(username, role);

        assertThat(card.findElement(By.id("main-name")).getText()).isEqualTo(username);
        assertThat(card.findElement(By.className("secondary-text")).getText()).isEqualTo(email);
        assertThat(card.findElement(By.className("role-label")).getText()).isEqualTo(role);
        assertThat(card.findElement(By.className("user-date")).getText()).isNotBlank();
        assertThat(card.findElement(By.className("track-status")).getText()).isEqualTo("Active");
        assertThat(card.findElement(By.className("music-status")).getText()).contains("Not connected");
        assertThat(card.findElements(By.className("make-admin-button"))).hasSize(role.equals("Admin") ? 0 : 1);
    }

    private void checkNoUsersFound() {
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
            By.cssSelector(".users-container .empty-state"), "No users found"));

        assertThat(driver.findElements(By.cssSelector(".users-container app-user-card"))).isEmpty();
    }

    // Playlist helpers
    private void openPlayer(WebDriver webDriver) {
        webDriver.get(BASE_URL + "/player");

        getWait(webDriver).until(ExpectedConditions.urlToBe(BASE_URL + "/player"));
        getWait(webDriver).until(
            ExpectedConditions.visibilityOfElementLocated(By.tagName("app-playlist-selector")));
    }

    private WebElement findPlaylistCard(WebDriver webDriver, String playlistName) {
        List<WebElement> cards = webDriver.findElements(By.cssSelector("app-playlist-selector app-playlist-card"));

        for (WebElement card : cards) {
            String name = card.findElement(By.id("main-name")).getText();

            if (name.equals(playlistName)) {
                return card;
            }
        }

        return null;
    }

    private WebElement getPlaylistCard(WebDriver webDriver, String playlistName) {
        return getWait(webDriver).until(d -> findPlaylistCard(d, playlistName));
    }

    private void createAdminPlaylist(String playlistName, TrackIdentity track) {
        openPlayer(driver);

        wait.until(ExpectedConditions.elementToBeClickable(By.id("open-playlist-editor-button"))).click();
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/create-playlist"));
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("playlist-name-input"))).sendKeys(playlistName);

        // Search for a previously loaded track
        WebElement searchInput = wait.until(
            ExpectedConditions.elementToBeClickable(By.cssSelector("app-search-component #search-input"))
        );

        searchInput.sendKeys(track.title());

        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("app-search-component #submit-search"))).click();

        WebElement trackCard = wait.until(
            d -> findTrackCard(d, "app-search-component .scroll-content", track)
        );

        wait.until(ExpectedConditions.elementToBeClickable(trackCard.findElement(By.id("main-button")))).click();
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("mat-panel-description"), "1 tracks"));

        // Save the playlist
        wait.until(ExpectedConditions.elementToBeClickable(By.id("create-playlist-button"))).click();
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));

        getPlaylistCard(driver, playlistName);
    }

    private void deleteAdminPlaylist(String playlistName) {
        openPlayer(driver);

        wait.until(ExpectedConditions.elementToBeClickable(By.id("personal-playlists-tab"))).click();

        WebElement playlistCard = getPlaylistCard(driver, playlistName);

        List<WebElement> buttons = playlistCard.findElements(By.tagName("button"));

        WebElement editButton = buttons.stream()
            .filter(button -> button.findElement(By.tagName("mat-icon")).getText().equals("edit"))
            .findFirst()
            .orElseThrow();

        wait.until(ExpectedConditions.elementToBeClickable(editButton)).click();
        wait.until(ExpectedConditions.urlContains(BASE_URL + "/modify/"));
        wait.until(ExpectedConditions.elementToBeClickable(By.id("delete-playlist-button"))).click();
        wait.until(ExpectedConditions.alertIsPresent()).accept();
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));
    }

    // Tests
    @Test
    @Tag("system")
    @DisplayName("Should navigate through the four Admin Portal tabs")
    void navigateThroughAdminPortalTabs() {
        // Given
        loginAsAdmin(driver);

        // When
        openAdminPortal();

        // Then
        List<WebElement> tabs = wait.until(
            ExpectedConditions.visibilityOfAllElementsLocatedBy(By.cssSelector("#admin-tabs [role='tab']"))
        );

        assertThat(tabs).hasSize(4);

        List<String> tabNames = tabs.stream()
            .map(tab -> tab.findElement(
                    By.className("tab-section")).getText())
            .toList();

        assertThat(tabNames).containsExactly(
                "Profile",
                "Track Moderation",
                "Inbox",
                "Users");

        // Profile
        openAdminTab("admin-profile-tab");
        checkActiveTabContent("app-profile-info");
        checkActiveTabContent(".admin-overview");

        // Track Moderation
        openAdminTab("admin-tracks-tab");
        checkActiveTabContent("app-track-moderation");

        // Inbox
        openAdminTab("admin-inbox-tab");
        checkActiveTabContent(".inbox-container");

        // Users
        openAdminTab("admin-users-tab");
        checkActiveTabContent(".overview-container");
        checkActiveTabContent(".users-container");

        // Return to Profile
        openAdminTab("admin-profile-tab");
        checkActiveTabContent("app-profile-info");

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/admin-portal");
    }

    @Test
    @Tag("system")
    @DisplayName("Should display the administrator profile and administration overview")
    void checkAdminProfileAndOverview() {
        // Given
        loginAsAdmin(driver);

        // When
        openAdminPortal();
        openAdminTab("admin-profile-tab");

        // Then
        checkActiveTabContent("app-profile-info");

        assertThat(driver.findElement(By.cssSelector("app-profile-info h4")).getText())
            .isEqualTo("Administrator Profile");

        assertThat(getProfileDetail("Username")).isEqualTo(ADMIN_USERNAME);
        assertThat(getProfileDetail("Email")).isEqualTo(ADMIN_EMAIL);
        assertThat(getProfileDetail("Member since")).isNotBlank();

        assertThat(driver.findElement(By.cssSelector("app-profile-info #profile-picture")).isDisplayed()).isTrue();

        assertThat(driver.findElement(By.cssSelector("app-profile-info .logout-btn")).isDisplayed()).isTrue();

        assertThat(driver.findElement(By.cssSelector("app-profile-info .purple-btn")).getText())
            .contains("Edit Profile");

        // Check the administration overview
        checkActiveTabContent(".admin-overview");

        assertThat(driver.findElement(
                By.cssSelector(".admin-overview h5")).getText()).isEqualTo("Administration Overview");

        Map<String, Integer> overview = readOverview(".admin-overview .admin-overview-item");

        assertThat(overview).containsOnlyKeys(
                "Registered Users",
                "Blocked Tracks",
                "Unread Messages",
                "Active Rooms");

        assertThat(overview.get("Registered Users")).isGreaterThanOrEqualTo(1);

        for (Integer value : overview.values()) {
            assertThat(value).isGreaterThanOrEqualTo(0);
        }
    }

    @Test
    @Tag("system")
    @DisplayName("Should block and unblock a track and update the search results")
    void blockAndUnblockTrack() {
        // Given
        loginAsAdmin(driver);

        TrackIdentity track = loadTrackFromSearch();

        openTrackModeration();

        selectModerationFilter("tracks-all-filter");
        searchModerationTrack(track.title());

        checkModerationTrack(track, false);

        // Check the Available filter
        selectModerationFilter("tracks-available-filter");
        checkModerationTrack(track, false);

        selectModerationFilter("tracks-all-filter");
        checkModerationTrack(track, false);

        try {
            // When: block the track
            changeTrackStatus(track, false);

            // Then
            checkModerationTrack(track, true);

            // The blocked track must not appear in Search
            checkTrackInSearch(track, false);

            // Return to Track Moderation
            openTrackModeration();

            searchModerationTrack(track.title());
            selectModerationFilter("tracks-blocked-filter");

            checkModerationTrack(track, true);

            // Unblock the track
            changeTrackStatus(track, true);

            // Check that the track is available again
            selectModerationFilter("tracks-available-filter");
            checkModerationTrack(track, false);

            // The unblocked track must appear in Search again
            checkTrackInSearch(track, true);

        } finally {
            // Restore the original track status if the test fails
            openTrackModeration();

            searchModerationTrack(track.title());

            selectModerationFilter("tracks-all-filter");

            WebElement card = wait.until(d -> findTrackCard(d, "app-track-moderation .scroll-content", track));

            String status = card.findElement(By.className("track-status")).getText();

            if (status.equals("Blocked")) {
                changeTrackStatus(track, true);
                checkModerationTrack(track, false);
            }
        }
    }

    @Test
    @Tag("system")
    @DisplayName("Should receive and manage messages from anonymous and registered users")
    void manageInboxMessages() {
        // Given
        String suffix = UUID.randomUUID().toString().substring(0, 8);

        WebDriver anonymousDriver = createDriver();

        checkUnauthenticatedUser(anonymousDriver);

        ContactMessage anonymousMessage = new ContactMessage(
                "ANONYMOUS",
                "guest_" + suffix + "@example.com",
                "GENERAL_INQUIRY",
                "General Inquiry",
                "Anonymous test message " + suffix);

        sendContactMessage(anonymousDriver, anonymousMessage, false);

        // Register an independent user
        WebDriver registeredDriver = createDriver();

        String username = generateUsername();

        register(registeredDriver, username);

        ContactMessage registeredMessage = new ContactMessage(
                username,
                username + "@example.com",
                "BUG_REPORT",
                "Bug Report",
                "Registered test message " + suffix);

        sendContactMessage(registeredDriver, registeredMessage, true);

        // When: authenticate as administrator
        loginAsAdmin(driver);
        openInbox();

        // Then: both messages must be new and unread
        checkInboxCard(anonymousMessage, false, "New");
        checkInboxCard(registeredMessage, false, "New");

        // Check the Unread filter
        selectInboxFilter("inbox-unread-filter");

        checkInboxCard(anonymousMessage, false, "New");
        checkInboxCard(registeredMessage, false, "New");

        // Return to All messages
        selectInboxFilter("inbox-all-filter");

        // Manage both messages
        manageMessage(anonymousMessage);
        manageMessage(registeredMessage);

        // Check the Resolved filter
        selectInboxFilter("inbox-resolved-filter");

        checkInboxCard(anonymousMessage, true, "Resolved");
        checkInboxCard(registeredMessage, true, "Resolved");

        // Reload the portal and verify persisted changes
        openInbox();

        checkInboxCard(anonymousMessage, true, "Resolved");
        checkInboxCard(registeredMessage, true, "Resolved");
    }

    @Test
    @Tag("system")
    @DisplayName("Should filter users and promote a registered user to administrator")
    void filterUsersAndPromoteToAdmin() {
        // Given
        String username = generateUsername();
        String email = username + "@example.com";

        register(driver, username);
        logout(driver);

        loginAsAdmin(driver);

        // When
        openUsers();

        // Then: check the Users Overview
        Map<String, Integer> overview = readOverview(".overview-container .overview-card");

        assertThat(overview).containsOnlyKeys("Total Users", "Active Users", "Suspended", "Administrators");
        assertThat(overview.get("Total Users")).isGreaterThanOrEqualTo(2);
        assertThat(overview.get("Active Users")).isEqualTo(overview.get("Total Users"));
        assertThat(overview.get("Suspended")).isZero();
        assertThat(overview.get("Administrators")).isGreaterThanOrEqualTo(1);

        int administratorsBefore = overview.get("Administrators");

        // Search for the registered user
        selectUserRole("user-role-all");

        searchUser(username);
        checkUserCard(username, email, "User");

        // Search by email
        searchUser(email);
        checkUserCard(username, email, "User");

        // Check the User role filter
        selectUserRole("user-role-user");
        checkUserCard(username, email, "User");

        // The user must not appear under the Admin role filter
        selectUserRole("user-role-admin");
        checkNoUsersFound();

        // Search for the existing administrator
        searchUser(ADMIN_EMAIL);

        checkUserCard(ADMIN_USERNAME, ADMIN_EMAIL, "Admin");

        // Return to the registered user
        selectUserRole("user-role-all");

        searchUser(username);

        WebElement userCard = getUserCard(username, "User");

        // Promote the user to administrator
        wait.until(ExpectedConditions.elementToBeClickable(userCard.findElement(By.className("make-admin-button")))).click();

        checkUserCard(username, email, "Admin");

        // Verify that the administrator counter has been updated
        wait.until(d -> {
            Map<String, Integer> updatedOverview = readOverview(".overview-container .overview-card");
            return updatedOverview.get("Administrators") == administratorsBefore + 1;
        });

        selectUserRole("user-role-admin");
        checkUserCard(username, email, "Admin");

        logout(driver);

        login(driver, username, email, PASSWORD);

        openAdminPortal();

        checkAuthenticatedUser(driver, username);

        checkActiveTabContent("app-profile-info");

        assertThat(driver.findElement(
            By.cssSelector("app-profile-info h4")
        ).getText()).isEqualTo("Administrator Profile");

        assertThat(getProfileDetail("Username")).isEqualTo(username);

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/admin-portal");
    }

    @Test
    @Tag("system")
    @DisplayName("Should display administrator playlists without editing controls to normal users")
    void createAdminPlaylistAndCheckUserDisplay() {
        // Given
        loginAsAdmin(driver);

        TrackIdentity track = loadTrackFromSearch();

        String playlistName = "Admin playlist " + UUID.randomUUID().toString().substring(0, 12);

        // When: create an administrator playlist
        createAdminPlaylist(playlistName, track);

        try {
            WebDriver userDriver = createDriver();
            String username = generateUsername();

            register(userDriver, username);
            openPlayer(userDriver);

            getWait(userDriver).until(ExpectedConditions.elementToBeClickable(By.id("global-playlists-tab"))).click();

            // Then
            WebElement playlistCard = getPlaylistCard(userDriver, playlistName);

            assertThat(playlistCard.findElement(By.id("main-name")).getText()).isEqualTo(playlistName);
            assertThat(playlistCard.findElement(By.className("secondary-text")).getText()).isEqualTo("1 tracks");

            List<WebElement> buttons = playlistCard.findElements(By.tagName("button"));
            assertThat(buttons).hasSize(1);

            WebElement playButton = buttons.get(0);

            assertThat(playButton.findElement(By.tagName("mat-icon")).getText()).isEqualTo("play_arrow");
            assertThat(playButton.isDisplayed()).isTrue();
            assertThat(playButton.isEnabled()).isTrue();

        } finally {
            deleteAdminPlaylist(playlistName);
        }
    }
}
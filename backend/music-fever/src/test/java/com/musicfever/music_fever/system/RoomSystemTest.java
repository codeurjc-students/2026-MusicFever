package com.musicfever.music_fever.system;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.openqa.selenium.By;
import org.openqa.selenium.ElementNotInteractableException;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.StaleElementReferenceException;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class RoomSystemTest {
    private static final String BASE_URL = "http://localhost:4200";
    private static final String PASSWORD = "test";
    private static final String PLAYLIST_TESTNAME = "Room test playlist";
    private static final String GUEST_USERNAME = "roomGuest";
    private static final String INVALID_CODE = "!!!!!!";

    protected WebDriver driver;
    protected WebDriverWait wait;

    private String hostUsername;
    private String participantUsername;

    private final List<WebDriver> drivers = new ArrayList<>();

    @BeforeEach
    void setUpTest() {
        hostUsername = generateUsername("host");
        participantUsername = generateUsername("participant");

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

    // Private Methods
    private String generateUsername(String prefix) {
        return prefix + UUID.randomUUID().toString()
                .replace("-", "").substring(0, 12);
    }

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
        WebDriverWait webDriverWait = new WebDriverWait(webDriver, Duration.ofSeconds(120));
        webDriverWait.ignoring(StaleElementReferenceException.class);

        return webDriverWait;
    }

    private void register(WebDriver webDriver, String username) {
        WebDriverWait userWait = getWait(webDriver);
        webDriver.get(BASE_URL + "/register");
        userWait.until(ExpectedConditions.visibilityOfElementLocated(By.id("register-form")));

        // Fill in the registration form
        webDriver.findElement(By.id("username-input")).sendKeys(username);
        webDriver.findElement(By.id("email-input")).sendKeys(username + "@gmail.com");

        List<WebElement> passwordInputs = webDriver.findElements(By.id("password-input"));

        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }

        // Register
        webDriver.findElement(By.id("register-button")).click();

        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        WebElement usernameElement = 
            userWait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("#user-info #username")));

        assertThat(usernameElement.getText()).contains(username);
    }

    private String getTrackName(WebElement trackCard) {
        return trackCard.findElement(By.id("main-name"))
            .getText()
            .replaceFirst("^\\d+\\.\\s*", "")
            .trim();
    }

    private List<WebElement> searchTracks(WebDriver webDriver, int minimumTracks) {
        WebDriverWait userWait = getWait(webDriver);

        // Search for RAYE through the embedded search component
        WebElement searchInput = userWait.until(
            ExpectedConditions.elementToBeClickable(
                    By.cssSelector("app-search-component #search-input")));

        searchInput.clear();
        searchInput.sendKeys("raye");

        webDriver.findElement(By.cssSelector("app-search-component #submit-search")).click();

        // Select the first artist
        WebElement artistCard = userWait.until(
            ExpectedConditions.elementToBeClickable(
                    By.cssSelector("app-search-component app-artist-card")));

        artistCard.click();

        List<WebElement> albums = userWait.until(
            ExpectedConditions.visibilityOfAllElementsLocatedBy(
                By.cssSelector("app-search-component app-album-card")));

        int numberOfAlbums = albums.size();

        // Find an album with enough tracks for the test
        for (int i = 0; i < numberOfAlbums; i++) {
            albums = userWait.until(
                ExpectedConditions.visibilityOfAllElementsLocatedBy(
                    By.cssSelector("app-search-component app-album-card")));

            WebElement albumCard = albums.get(i);
            albumCard.click();

            userWait.until(ExpectedConditions.stalenessOf(albumCard));

            userWait.until(ExpectedConditions.invisibilityOfElementLocated(
                By.cssSelector("app-search-component mat-spinner")));

            List<WebElement> tracks = userWait.until(
                ExpectedConditions.visibilityOfAllElementsLocatedBy(
                    By.cssSelector("app-search-component app-track-card")));

            if (tracks.size() >= minimumTracks) {
                return tracks;
            }

            // Return to the artist's albums
            userWait.until(ExpectedConditions.elementToBeClickable(
                By.cssSelector("app-search-component .back-btn"))).click();

            userWait.until(ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("app-search-component app-album-card")));
        }

        throw new AssertionError("No album with at least " + minimumTracks + " tracks found");
    }

    private void clickCardButton(WebDriver webDriver, WebElement card, String icon) {
        WebElement button = card.findElement(
            By.xpath(".//button[mat-icon[normalize-space(.)='" + icon + "']]"));

        getWait(webDriver).until(ExpectedConditions.elementToBeClickable(button)).click();
    }

    private void createPlaylist(WebDriver webDriver) {
        WebDriverWait userWait = getWait(webDriver);

        webDriver.get(BASE_URL + "/player");

        WebElement createPlaylistButton = userWait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(., 'Create Playlist')]")));

        createPlaylistButton.click();

        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/create-playlist"));

        WebElement nameInput = userWait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("mat-form-field input[required]")));

        nameInput.sendKeys(PLAYLIST_TESTNAME);

        // Add a track to the default playlist
        List<WebElement> tracks = searchTracks(webDriver, 1);

        clickCardButton(webDriver, tracks.get(0), "library_add");

        WebElement tracklist = webDriver.findElement(By.tagName("mat-panel-description"));

        userWait.until(ExpectedConditions.textToBePresentInElement(tracklist, "1 tracks"));
        assertThat(tracklist.getText()).isEqualTo("1 tracks");

        // Save the playlist
        userWait.until(ExpectedConditions.elementToBeClickable(By.xpath("//button[contains(., 'Create Playlist')]"))).click();

        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));

        assertThat(webDriver.getCurrentUrl()).isEqualTo(BASE_URL + "/player");
    }

    private void checkLobby(WebDriver webDriver) {
        WebDriverWait userWait = getWait(webDriver);

        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/rooms"));

        List<WebElement> options = userWait.until(
            ExpectedConditions.visibilityOfAllElementsLocatedBy(
                By.className("btn-room-selector")));

        assertThat(options).hasSize(2);

        assertThat(options.get(0)
            .findElement(By.className("title")).getText())
            .isEqualTo("Join Room");

        assertThat(options.get(1)
            .findElement(By.className("title")).getText())
            .isEqualTo("Create Room");

        assertThat(webDriver.findElements(By.tagName("app-overview"))).isEmpty();
    }

    private void openSpotifyWarning() {
        driver.get(BASE_URL + "/rooms");

        checkLobby(driver);

        // Open the Create Room option
        wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//button[contains(@class, 'btn-room-selector') and contains(., 'Create Room')]"))).click();

        WebElement createRoomButton = wait.until(ExpectedConditions.visibilityOfElementLocated(By.xpath("//div[contains(@class, 'room-selector')]//button[contains(., 'Create Room')]")));

        // A playlist must be selected before creating a room
        assertThat(createRoomButton.isEnabled()).isFalse();

        WebElement playlistCard = wait.until(ExpectedConditions.visibilityOfElementLocated(By.xpath("//app-playlist-selector//app-playlist-card[.//p[@id='main-name' and normalize-space(.)='" + PLAYLIST_TESTNAME + "']]")));

        // Select the personal playlist
        playlistCard.findElement(By.cssSelector(".container.selectable")).click();

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("app-playlist-selector app-playlist-card .selected")));

        wait.until(ExpectedConditions.elementToBeClickable(createRoomButton)).click();

        // Wait for the Spotify warning
        WebElement warning = wait.until(ExpectedConditions.visibilityOfElementLocated(By.className("warning-container")));

        assertThat(warning.getText()).contains("Spotify not connected");
        assertThat(warning.findElement(By.className("warning-icon")).getText()).isEqualTo("headphones");
        assertThat(warning.findElement(By.className("back-btn")).getText()).isEqualTo("Back");
        assertThat(warning.findElement(By.className("purple-btn")).getText()).isEqualTo("Continue");
    }

    private String createRoom() {
        openSpotifyWarning();

        // Continue without Spotify
        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector(".warning-container .purple-btn"))).click();

        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.className("warning-container")));

        // Wait for the room overview
        WebElement roomCode = wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".room-code span")));

        String code = roomCode.getText().trim();

        assertThat(code).matches("[A-Z0-9]{6}");

        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/rooms/" + code));

        return code;
    }

    private String createRoomAsHost() {
        register(driver, hostUsername);
        createPlaylist(driver);

        return createRoom();
    }

    private void checkPlaybackState(WebDriver webDriver, boolean playing) {
        String expectedIcon = playing ? "pause" : "play_arrow";
        WebElement playbackButton = getWait(webDriver)
            .until(ExpectedConditions.visibilityOfElementLocated(By.xpath("//app-player-component//button[mat-icon[normalize-space(.)='" + expectedIcon + "']]")));
        assertThat(playbackButton.isDisplayed()).isTrue();
    }

    private void checkPlayerButtonEnabled(String icon, boolean enabled) {
        WebElement button = wait.until(d -> {
            WebElement element = 
                d.findElement(By.xpath("//app-player-component//button[mat-icon[normalize-space(.)='" + icon + "']]"));
            return element.isEnabled() == enabled ? element : null;
        });
        assertThat(button.isEnabled()).isEqualTo(enabled);
    }

    private void checkRoomHeader(WebDriver webDriver, String code, String expectedHost, int expectedParticipants) {
        WebDriverWait userWait = getWait(webDriver);

        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/rooms/" + code));

        WebElement title = userWait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector(".room-header h2")));

        assertThat(title.getText()).isEqualTo("Room " + code);
        WebElement host = webDriver.findElement(By.cssSelector(".room-header .purple"));

        assertThat(host.getText()).isEqualTo(expectedHost);
        WebElement participants = webDriver.findElement(
                By.xpath("//div[contains(@class, 'room-header')]"
                        + "//p[normalize-space(.)='Participants']"
                        + "/following-sibling::p[1]"));

        assertThat(participants.getText()).isEqualToNormalizingWhitespace(expectedParticipants + " connected");
    }

    private void checkHostDisplay(String code, int participants) {
        checkRoomHeader(driver, code, "You", participants);

        // Check the host actions
        WebElement closeButton = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//button[contains(., 'Close Room')]")));

        assertThat(closeButton.isDisplayed()).isTrue();

        assertThat(driver.findElements(By.xpath("//button[contains(., 'Leave Room')]"))).isEmpty();

        // Check the room code and QR code
        assertThat(driver.findElement(By.cssSelector(".room-code span")).getText()).isEqualTo(code);

        assertThat(driver.findElement(By.tagName("qrcode")).isDisplayed()).isTrue();

        assertThat(driver.findElement(By.className("copy-btn")).isDisplayed()).isTrue();

        // Check the default playlist
        WebElement defaultPlaylist = driver.findElement(By.className("default-playlist"));

        assertThat(defaultPlaylist.findElement(By.tagName("h3")).getText()).isEqualTo("Default Playlist");

        assertThat(defaultPlaylist.findElement(By.tagName("h4")).getText()).isEqualTo(PLAYLIST_TESTNAME);

        assertThat(defaultPlaylist.findElement(By.cssSelector(".playlist-info .description")).getText()).isEqualTo("1 songs");

        // Check the player controls
        assertThat(driver.findElements(By.cssSelector("app-player-component .player-button"))).hasSize(3);

        // Check the host add modes
        List<WebElement> addModes = driver.findElements(By.cssSelector(".add-mode mat-radio-button"));

        assertThat(addModes).hasSize(2);
        assertThat(addModes.get(0).getText()).isEqualTo("As host");
        assertThat(addModes.get(1).getText()).isEqualTo("As participant");
        assertThat(driver.findElement(By.tagName("app-search-component")).isDisplayed()).isTrue();
    }

    private void checkParticipantDisplay(WebDriver webDriver, String code, int participants) {
        WebDriverWait userWait = getWait(webDriver);

        checkRoomHeader(webDriver, code, hostUsername, participants);

        // Check the participant actions
        WebElement leaveButton = userWait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//button[contains(., 'Leave Room')]")));

        assertThat(leaveButton.isDisplayed()).isTrue();
        assertThat(webDriver.findElements(By.xpath("//button[contains(., 'Close Room')]"))).isEmpty();

        // Host-only elements must not be displayed
        assertThat(webDriver.findElements(By.className("room-sidebar"))).isEmpty();
        assertThat(webDriver.findElements(By.tagName("qrcode"))).isEmpty();
        assertThat(webDriver.findElements(By.className("default-playlist"))).isEmpty();
        assertThat(webDriver.findElements(By.className("add-mode-container"))).isEmpty();

        // The player is visible but has no playback controls
        assertThat(webDriver.findElement(By.tagName("app-player-component")).isDisplayed()).isTrue();
        assertThat(webDriver.findElements(By.cssSelector("app-player-component .player-button"))).isEmpty();

        // Participants can access the queue and search component
        assertThat(webDriver.findElement(By.cssSelector(".queue-header h4")).getText()).isEqualTo("Queue");
        assertThat(webDriver.findElement(By.tagName("app-search-component")).isDisplayed()).isTrue();
    }

    private void openJoinRoom(WebDriver webDriver) {
        WebDriverWait userWait = getWait(webDriver);

        webDriver.get(BASE_URL + "/rooms");

        userWait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//button[contains(@class, 'btn-room-selector')"
                + " and contains(., 'Join Room')]")))
            .click();

        userWait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".room-selector")));
    }

    private WebElement getRoomCodeInput(WebDriver webDriver) {
        return getWait(webDriver).until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector(".room-selector input[maxlength='6']")));
    }

    private void fillJoinRoom(WebDriver webDriver, String code, String guestUsername) {
        WebElement codeInput = getRoomCodeInput(webDriver);

        codeInput.clear();
        codeInput.sendKeys(code);

        if (guestUsername != null) {
            WebElement usernameInput = getWait(webDriver).until(
                ExpectedConditions.visibilityOfElementLocated(
                    By.cssSelector(".anonymous-display input")));

            usernameInput.clear();
            usernameInput.sendKeys(guestUsername);
        }
    }

    private void submitJoinRoom(WebDriver webDriver) {
        getWait(webDriver).until(
            ExpectedConditions.elementToBeClickable(
                    By.xpath("//div[contains(@class, 'room-selector')]"
                            + "//button[contains(., 'Join Room')]")))
            .click();
    }

    private void joinRoom(WebDriver webDriver, String code, String guestUsername) {
        openJoinRoom(webDriver);

        fillJoinRoom(webDriver, code, guestUsername);
        submitJoinRoom(webDriver);

        WebDriverWait userWait = getWait(webDriver);
        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/rooms/" + code));
        userWait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".room-header h2")));
    }

    private void checkInvalidRoomCode(WebDriver webDriver, String guestUsername) {
        fillJoinRoom(webDriver, INVALID_CODE, guestUsername);
        submitJoinRoom(webDriver);

        WebElement error = getWait(webDriver).until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//mat-error[normalize-space(.)=" + "'Invalid room code']")));

        assertThat(error.getText()).isEqualTo("Invalid room code");
        assertThat(webDriver.getCurrentUrl()).isEqualTo(BASE_URL + "/rooms");
    }

    private void checkEmptyQueue(WebDriver webDriver) {
        WebElement emptyQueue = getWait(webDriver).until(
            ExpectedConditions.visibilityOfElementLocated(
                By.className("empty-queue")));

        assertThat(emptyQueue.findElement(By.className("title")).getText()).isEqualTo("Empty queue!");
        assertThat(webDriver.findElement(By.cssSelector(".queue-header .tab-name")).getText()).isEqualTo("0 songs");
        checkQueue(webDriver, List.of());
    }

    private void checkQueue(WebDriver webDriver, List<String> expectedTracks) {
        // Wait until the queue matches the expected order
        getWait(webDriver).until(d -> {
            List<WebElement> cards = d.findElements(
                By.xpath("//app-overview//div[contains(@class, 'queue-header')]"
                        + "/following-sibling::div[contains(@class, 'scroll-content')]"
                        + "//app-track-card"));

            List<String> actualTracks = new ArrayList<>();

            for (WebElement card : cards) {
                actualTracks.add(getTrackName(card));
            }

            return actualTracks.equals(expectedTracks);
        });

        List<WebElement> queueCards = webDriver.findElements(
            By.xpath("//app-overview//div[contains(@class, 'queue-header')]"
                    + "/following-sibling::div[contains(@class, 'scroll-content')]"
                    + "//app-track-card"));

        List<String> actualTracks = new ArrayList<>();

        for (WebElement queueCard : queueCards) {
            actualTracks.add(getTrackName(queueCard));
        }

        assertThat(actualTracks).containsExactlyElementsOf(expectedTracks);

        getWait(webDriver).until(
            ExpectedConditions.textToBePresentInElementLocated(
                    By.cssSelector(".queue-header .tab-name"),
                    expectedTracks.size() + " songs"));

        assertThat(webDriver.findElement(By.cssSelector(".queue-header .tab-name")).getText()).isEqualTo(expectedTracks.size() + " songs");
    }

    private void selectAddMode(String mode) {
        WebElement radioButton = wait.until(
            ExpectedConditions.elementToBeClickable(
                    By.xpath("//mat-radio-button[normalize-space(.)='"
                            + mode + "']")));

        radioButton.click();

        assertThat(radioButton.findElement(By.tagName("input")).isSelected()).isTrue();
    }

    private void addTrackToQueue(WebDriver webDriver, WebElement trackCard, List<String> expectedTracks) {
        clickCardButton(webDriver, trackCard, "library_add");
        checkQueue(webDriver, expectedTracks);
    }

    private void refreshRoom(WebDriver webDriver) {
        getWait(webDriver).until(
            ExpectedConditions.elementToBeClickable(
                    By.xpath("//div[contains(@class, 'queue-header')]"
                            + "//button[mat-icon[normalize-space(.)='refresh']]")))
            .click();
    }

    private void checkCurrentTrack(WebDriver webDriver, String expectedTrack) {
        WebElement currentTrack = getWait(webDriver).until(d -> {
            WebElement element = d.findElement(
                    By.cssSelector("app-player-component .info-frame .title"));

            return element.isDisplayed()
                    && element.getText().equals(expectedTrack)
                            ? element
                            : null;
        });

        assertThat(currentTrack.getText()).isEqualTo(expectedTrack);
    }

    private void clickPlayerButton(String icon) {
        wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//app-player-component//button"
                    + "[mat-icon[normalize-space(.)='" + icon + "']]")))
            .click();
    }

    private void leaveRoom(WebDriver webDriver) {
        getWait(webDriver).until(
            ExpectedConditions.elementToBeClickable(
                    By.xpath("//button[contains(., 'Leave Room')]")))
            .click();

        checkLobby(webDriver);
    }

    private void closeRoom() {
        wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//button[contains(., 'Close Room')]"))).click();
        checkLobby(driver);
    }

    private void clickProfileTab(String name) {
        wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//mat-tab-group[contains(@class, 'profile-tabs')]"
                    + "//*[@role='tab'][.//span[normalize-space(.)='"
                    + name + "']]")))
            .click();
    }

    private void clickRoomFilter(String name) {
        wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//mat-tab-group"
                    + "[contains(@class, 'profile-room-filter')]"
                    + "//*[@role='tab' and normalize-space(.)='"
                    + name + "']")))
            .click();
    }

    private void clickOverviewTab(String name) {
        wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//mat-tab-group[contains(@class, 'overview-tabs')]"
                    + "//*[@role='tab' and normalize-space(.)='"
                    + name + "']")))
            .click();
    }

    private String getOverviewDetail(String name) {
        return wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                    By.xpath("//app-room-overview//dl"
                            + "[dt[normalize-space(.)='" + name + "']]/dd")))
            .getText();
    }

    private List<WebElement> getHistoryTracks(int expectedSize) {
        return wait.until(ExpectedConditions.numberOfElementsToBe(
            By.cssSelector(
                    "app-room-overview .overview-tabs "
                            + ".mat-mdc-tab-body-active app-track-card"),
            expectedSize));
    }

    private void checkParticipantCard(String username, String userType) {
        WebElement participantCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                    By.xpath("//app-participant-card"
                            + "[.//p[@id='main-name' and normalize-space(.)='"
                            + username + "']]")));

        assertThat(participantCard.findElement(By.id("main-name")).getText()).isEqualTo(username);
        assertThat(participantCard.findElement(By.className("tab-name")).getText()).isEqualTo(userType);
    }

    private void checkHistoryTrack(WebElement trackCard, String expectedName, String state) {
        // Wait until the track name is displayed
        WebElement trackName = trackCard.findElement(By.id("main-name"));

        wait.until(ExpectedConditions.textToBePresentInElement(trackName, expectedName));
        assertThat(trackName.getText()).isEqualTo(expectedName);

        // Check the playback state
        WebElement trackState = trackCard.findElement(By.className("tab-name"));

        wait.until(ExpectedConditions.textToBePresentInElement(trackState, state));
        assertThat(trackState.getText()).isEqualTo(state);

        // Check the track dates
        WebElement dates = trackCard.findElement(By.className("track-dates"));

        wait.until(ExpectedConditions.textToBePresentInElement(dates, "Added at"));
        assertThat(dates.getText()).contains("Added at");

        if (state.equals("Played")) {
            assertThat(dates.getText()).contains("Played at");
        }
    }

    // Tests
    @Test
    @Tag("system")
    void createRoomAndCheckHostDisplay() {
        String code = createRoomAsHost();
        checkHostDisplay(code, 0);
        checkEmptyQueue(driver);
        closeRoom();
    }

    @ParameterizedTest(name = "{0}")
    @Tag("system")
    @CsvSource({
            "Join room as registered user, true",
            "Join room as guest, false"
    })
    void joinRoomAndCheckParticipantDisplay(String testName, boolean registered) {
        String code = createRoomAsHost();

        // Create an independent session for the participant
        WebDriver participantDriver = createDriver();

        if (registered) {
            register(participantDriver, participantUsername);
        }

        openJoinRoom(participantDriver);

        // Check the join form according to the authentication state
        if (registered) {
            assertThat(participantDriver.findElements(By.className("anonymous-display"))).isEmpty();
        } else {
            assertThat(participantDriver.findElement(By.className("anonymous-display")).isDisplayed()).isTrue();
        }

        WebElement joinButton = participantDriver.findElement(
            By.xpath("//div[contains(@class, 'room-selector')]"
                    + "//button[contains(., 'Join Room')]"));

        // The join button is disabled without a room code
        assertThat(joinButton.isEnabled()).isFalse();

        String guestUsername = registered ? null : GUEST_USERNAME;

        // Try joining with an invalid room code
        checkInvalidRoomCode(participantDriver, guestUsername);

        // Join with the correct room code
        fillJoinRoom(participantDriver, code, guestUsername);
        submitJoinRoom(participantDriver);

        checkParticipantDisplay(participantDriver, code, 1);
        checkEmptyQueue(participantDriver);

        // Reload the host overview to update the participant count
        driver.navigate().refresh();

        checkHostDisplay(code, 1);

        closeRoom();
    }

    @Test
    @Tag("system")
    void joinRoomWithDuplicatedGuestUsername() {
        String code = createRoomAsHost();

        // Join the room as a guest
        WebDriver firstGuest = createDriver();

        joinRoom(firstGuest, code, GUEST_USERNAME);
        checkParticipantDisplay(firstGuest, code, 1);

        // Try joining with the same username from another session
        WebDriver secondGuest = createDriver();

        openJoinRoom(secondGuest);
        fillJoinRoom(secondGuest, code, GUEST_USERNAME);
        submitJoinRoom(secondGuest);

        WebElement error = getWait(secondGuest).until(
            ExpectedConditions.visibilityOfElementLocated(
                    By.xpath("//mat-error[normalize-space(.)="
                            + "'This username already exists in the room']")));

        assertThat(error.getText()).isEqualTo("This username already exists in the room");
        assertThat(secondGuest.getCurrentUrl()).isEqualTo(BASE_URL + "/rooms");
        assertThat(secondGuest.findElements(By.tagName("app-overview"))).isEmpty();

        // Check that only the first guest joined the room
        driver.navigate().refresh();

        checkHostDisplay(code, 1);

        closeRoom();
    }

    @Test
    @Tag("system")
    void addTracksAndCheckFairPriorityQueue() {
        String code = createRoomAsHost();
        WebDriver participantDriver = createDriver();
        joinRoom(participantDriver, code, GUEST_USERNAME);

        // Search for four tracks from the host session
        List<WebElement> hostTracks = searchTracks(driver, 4);

        String firstTrack = getTrackName(hostTracks.get(0));
        String secondTrack = getTrackName(hostTracks.get(1));
        String fifthTrack = getTrackName(hostTracks.get(2));
        String sixthTrack = getTrackName(hostTracks.get(3));

        // Search for two tracks from the participant session
        List<WebElement> participantTracks = searchTracks(participantDriver, 2);

        String thirdTrack = getTrackName(participantTracks.get(0));
        String fourthTrack = getTrackName(participantTracks.get(1));

        // The host adds two tracks as a participant
        selectAddMode("As participant");

        addTrackToQueue(driver, hostTracks.get(0), List.of(firstTrack));
        addTrackToQueue(driver, hostTracks.get(1), List.of(firstTrack, secondTrack));

        // The participant adds the first track
        addTrackToQueue(participantDriver, participantTracks.get(0), List.of(firstTrack, thirdTrack, secondTrack));

        // The participant adds the second track
        addTrackToQueue(participantDriver, participantTracks.get(1), List.of(firstTrack, thirdTrack, secondTrack, fourthTrack));

        // Refresh the host queue
        refreshRoom(driver);

        checkQueue(driver, List.of(firstTrack, thirdTrack, secondTrack, fourthTrack));

        // Tracks added as host have priority over participant tracks
        selectAddMode("As host");
        addTrackToQueue(driver, hostTracks.get(2), List.of(fifthTrack, firstTrack, thirdTrack, secondTrack, fourthTrack));
        addTrackToQueue(driver, hostTracks.get(3), List.of(fifthTrack, sixthTrack, firstTrack, thirdTrack, secondTrack, fourthTrack));

        // Check that both users see the same queue
        refreshRoom(participantDriver);
        checkQueue(participantDriver, List.of(fifthTrack, sixthTrack, firstTrack, thirdTrack, secondTrack, fourthTrack));

        // Play the first track and check the new queue
        clickPlayerButton("skip_next");
        checkCurrentTrack(driver, fifthTrack);
        checkQueue(driver, List.of(sixthTrack, firstTrack, thirdTrack, secondTrack, fourthTrack));

        // Refresh the participant player and queue
        refreshRoom(participantDriver);
        checkCurrentTrack(participantDriver, fifthTrack);
        checkQueue(participantDriver, List.of(sixthTrack, firstTrack, thirdTrack, secondTrack, fourthTrack));

        closeRoom();
    }

    @Test
    @Tag("system")
    void returnToRoomsAndRedirectToActiveRoom() {
        String code = createRoomAsHost();

        checkHostDisplay(code, 0);

        // Navigate away from the active room
        driver.get(BASE_URL + "/home");

        wait.until(ExpectedConditions.urlToBe(
                BASE_URL + "/home"));

        assertThat(driver.getCurrentUrl())
                .isEqualTo(BASE_URL + "/home");

        assertThat(driver.findElements(
                By.tagName("app-overview"))).isEmpty();

        // Return to Rooms
        driver.get(BASE_URL + "/rooms");

        // The room guard must redirect to the active room
        wait.until(ExpectedConditions.urlToBe(
                BASE_URL + "/rooms/" + code));

        checkHostDisplay(code, 0);
        checkEmptyQueue(driver);

        closeRoom();
    }

    @ParameterizedTest(name = "{0}")
    @Tag("system")
    @CsvSource({
            "Leave room as registered user, true",
            "Leave room as guest, false"
    })
    void participantLeavesRoom(
            String testName, boolean registered) {
        String code = createRoomAsHost();

        WebDriver participantDriver = createDriver();

        if (registered) {
            register(participantDriver, participantUsername);
        }

        joinRoom(
                participantDriver,
                code,
                registered ? null : GUEST_USERNAME);

        checkParticipantDisplay(participantDriver, code, 1);

        // Check the host participant count
        driver.navigate().refresh();

        checkHostDisplay(code, 1);

        // Leave the room
        leaveRoom(participantDriver);

        // Navigate back to Rooms and check that the room is not active
        participantDriver.get(BASE_URL + "/home");
        participantDriver.get(BASE_URL + "/rooms");

        checkLobby(participantDriver);

        // Check that the participant is no longer connected
        driver.navigate().refresh();

        checkHostDisplay(code, 0);

        closeRoom();
    }

    @Test
    @Tag("system")
    void closeRoomAndDisconnectParticipants() {
        String code = createRoomAsHost();

        // Join as a registered user
        WebDriver registeredParticipant = createDriver();

        register(registeredParticipant, participantUsername);

        joinRoom(registeredParticipant, code, null);
        checkParticipantDisplay(registeredParticipant, code, 1);

        // Join as a guest
        WebDriver guestParticipant = createDriver();

        joinRoom(guestParticipant, code, GUEST_USERNAME);
        checkParticipantDisplay(guestParticipant, code, 2);

        // Reload the registered participant overview
        registeredParticipant.navigate().refresh();

        checkParticipantDisplay(registeredParticipant, code, 2);

        // Check that both participants are connected
        driver.navigate().refresh();

        checkHostDisplay(code, 2);

        // Close the room as host
        closeRoom();

        // Both participants must return to the lobby
        registeredParticipant.get(BASE_URL + "/rooms");
        checkLobby(registeredParticipant);

        guestParticipant.get(BASE_URL + "/rooms");
        checkLobby(guestParticipant);

        // The host must also remain in the lobby
        driver.get(BASE_URL + "/rooms");
        checkLobby(driver);
    }

    @Test
    @Tag("system")
    void checkRoomHistoryAndViewDetails() {
        String code = createRoomAsHost();

        // Join the room as a guest
        WebDriver participantDriver = createDriver();

        joinRoom(participantDriver, code, GUEST_USERNAME);
        checkParticipantDisplay(participantDriver, code, 1);

        // Search for two tracks
        List<WebElement> hostTracks = searchTracks(driver, 2);

        String firstTrack = getTrackName(hostTracks.get(0));
        String secondTrack = getTrackName(hostTracks.get(1));

        assertThat(firstTrack).isNotEqualTo(secondTrack);

        // Add the first track as host
        selectAddMode("As host");

        addTrackToQueue(
                driver, hostTracks.get(0),
                List.of(firstTrack));

        // Add the second track as guest
        List<WebElement> participantTracks = searchTracks(
                participantDriver, 2);

        WebElement secondTrackCard = participantTracks.stream()
                .filter(card -> getTrackName(card).equals(secondTrack))
                .findFirst()
                .orElseThrow();

        addTrackToQueue(
                participantDriver, secondTrackCard,
                List.of(firstTrack, secondTrack));

        // Refresh the host queue
        refreshRoom(driver);

        checkQueue(driver, List.of(firstTrack, secondTrack));

        // Play the first track
        clickPlayerButton("skip_next");

        checkCurrentTrack(driver, firstTrack);
        checkQueue(driver, List.of(secondTrack));

        // Play the second track
        clickPlayerButton("skip_next");

        checkCurrentTrack(driver, secondTrack);
        checkEmptyQueue(driver);

        // Play a default playlist track so both added tracks
        // are stored in the playback history
        clickPlayerButton("skip_next");

        checkEmptyQueue(driver);

        // Close the room
        closeRoom();

        // Navigate to the host profile
        driver.get(BASE_URL + "/profile");

        wait.until(ExpectedConditions.visibilityOfElementLocated(
                By.className("profile-tabs")));

        // Open My Rooms
        clickProfileTab("My Rooms");

        // Check the room counters
        wait.until(ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//mat-tab-group"
                        + "[contains(@class, 'profile-room-filter')]"
                        + "//*[@role='tab' and normalize-space(.)='All (1)']")));

        assertThat(driver.findElements(
                By.xpath("//mat-tab-group"
                        + "[contains(@class, 'profile-room-filter')]"
                        + "//*[@role='tab' and normalize-space(.)='Hosted (1)']")))
                .hasSize(1);

        assertThat(driver.findElements(
                By.xpath("//mat-tab-group"
                        + "[contains(@class, 'profile-room-filter')]"
                        + "//*[@role='tab' and normalize-space(.)='Joined (0)']")))
                .hasSize(1);

        // Check the All filter
        List<WebElement> rooms = wait.until(
                ExpectedConditions.visibilityOfAllElementsLocatedBy(
                        By.cssSelector(
                                ".profile-room-filter "
                                        + ".mat-mdc-tab-body-active app-room-card")));

        assertThat(rooms).hasSize(1);
        assertThat(rooms.get(0).findElement(By.id("main-name")).getText()).isEqualTo("Room " + code);

        WebElement roomRole = rooms.get(0).findElement(By.className("tab-name"));
        wait.until(ExpectedConditions.textToBePresentInElement(roomRole, "HOST"));
        assertThat(roomRole.getText()).isEqualTo("HOST");

        // Check the Hosted filter
        clickRoomFilter("Hosted (1)");

        wait.until(d -> {
            WebElement element = d.findElement(
                    By.cssSelector(".profile-room-filter "
                            + ".mat-mdc-tab-body-active app-room-card #main-name"));

            return element.isDisplayed()
                    && element.getText().equals("Room " + code)
                            ? element
                            : null;
        });

        rooms = wait.until(
                ExpectedConditions.visibilityOfAllElementsLocatedBy(
                        By.cssSelector(
                                ".profile-room-filter "
                                        + ".mat-mdc-tab-body-active app-room-card")));

        assertThat(rooms).hasSize(1);

        String hostedRoomText = wait.until(d -> {
            WebElement roomName = d.findElement(
                By.cssSelector(".profile-room-filter "
                    + ".mat-mdc-tab-body-active app-room-card #main-name")
            );

            String name = roomName.getText();

            return name.equals("Room " + code) ? name : null;
        });

        assertThat(hostedRoomText).isEqualTo("Room " + code);

        // Check the Joined filter
        clickRoomFilter("Joined (0)");

        WebElement emptyRoomsTitle = wait.until(d -> {
            WebElement element = d.findElement(
                    By.cssSelector(".profile-room-filter "
                            + ".mat-mdc-tab-body-active .empty-rooms .title"));

            return element.isDisplayed()
                    && element.getText().equals("No rooms yet!")
                            ? element
                            : null;
        });

        assertThat(emptyRoomsTitle.getText())
                .isEqualTo("No rooms yet!");

        // Return to All and open the room details
        clickRoomFilter("All (1)");

        wait.until(d -> {
            WebElement roomCard = d.findElement(
                By.cssSelector(".profile-room-filter "
                    + ".mat-mdc-tab-body-active app-room-card")
            );

            return roomCard.findElement(By.id("main-name")).getText().equals("Room " + code);
        });

        wait.until(d -> {
            WebElement detailsButton = d.findElement(
                By.cssSelector(".profile-room-filter "
                    + ".mat-mdc-tab-body-active app-room-card button.purple-btn")
            );

            if (!detailsButton.isDisplayed() || !detailsButton.isEnabled()) {
                return false;
            }

            try {
                detailsButton.click();
                return true;
            } catch (ElementNotInteractableException e) {
                return false;
            }
        });

        wait.until(ExpectedConditions.visibilityOfElementLocated(By.tagName("app-room-overview")));

        // Check the room overview
        assertThat(getOverviewDetail("Room Code")).isEqualTo(code);
        assertThat(getOverviewDetail("Host")).contains("You");
        assertThat(getOverviewDetail("Session Date")).isNotBlank();

        // Check the participants
        List<WebElement> participants = wait.until(
            ExpectedConditions.numberOfElementsToBe(
                    By.cssSelector(
                            "app-room-overview app-participant-card"),
                    2));

        assertThat(participants).hasSize(2);

        checkParticipantCard(hostUsername, "Registered User");
        checkParticipantCard("_" + GUEST_USERNAME, "Guest");

        // Check the played songs
        clickOverviewTab("Played Songs");

        List<WebElement> playedSongs = getHistoryTracks(2);

        assertThat(playedSongs).hasSize(2);
        checkHistoryTrack(playedSongs.get(0), firstTrack, "Played");
        checkHistoryTrack(playedSongs.get(1), secondTrack, "Played");

        // Check the songs added by the host
        clickOverviewTab("Your Songs");

        List<WebElement> mySongs = getHistoryTracks(1);
        assertThat(mySongs).hasSize(1);
        checkHistoryTrack(mySongs.get(0), firstTrack, "Played");

        // Check the Stats tab
        clickOverviewTab("Stats");

        WebElement stats = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                    By.cssSelector(
                            "app-room-overview .mat-mdc-tab-body-active "
                                    + ".tbd-container h2")));

        assertThat(stats.getText()).isEqualTo("Coming soon");

        // Return to the room history
        clickOverviewTab("Played Songs");

        playedSongs = getHistoryTracks(2);

        // Search for the first played track through the search button
        clickCardButton(driver, playedSongs.get(0), "search");

        wait.until(ExpectedConditions.urlContains(BASE_URL + "/search?search="));

        URI searchUri = URI.create(driver.getCurrentUrl());

        String searchQuery = URLDecoder.decode(
                searchUri.getRawQuery(),
                StandardCharsets.UTF_8);

        assertThat(searchUri.getPath()).isEqualTo("/search");

        assertThat(searchQuery)
                .isEqualTo("search=" + firstTrack);
    }

    @Test
    @Tag("system")
    void cancelRoomCreationWithoutSpotify() {
        // Given
        register(driver, hostUsername);
        createPlaylist(driver);

        // When
        openSpotifyWarning();

        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector(".warning-container .back-btn"))).click();

        // Then
        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.className("warning-container")));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/rooms");
        assertThat(driver.findElements(By.tagName("app-overview"))).isEmpty();

        // Verify that no active room was created
        driver.navigate().refresh();

        checkLobby(driver);

        // Verify that the user can still create a room
        String code = createRoom();

        checkHostDisplay(code, 0);
        checkEmptyQueue(driver);

        closeRoom();
    }

    @Test
    @Tag("system")
    void playAndPauseRoomTracksWithoutSpotify() {
        // Given
        String code = createRoomAsHost();

        checkHostDisplay(code, 0);
        checkEmptyQueue(driver);

        // No track is currently playing
        checkCurrentTrack(driver, "---");
        checkPlaybackState(driver, false);
        checkPlayerButtonEnabled("play_arrow", false);
        checkPlayerButtonEnabled("skip_previous", false);

        // Search for two tracks
        List<WebElement> tracks = searchTracks(driver, 2);

        String firstTrack = getTrackName(tracks.get(0));
        String secondTrack = getTrackName(tracks.get(1));

        assertThat(firstTrack).isNotEqualTo(secondTrack);

        // Add tracks as host
        selectAddMode("As host");

        addTrackToQueue(driver, tracks.get(0), List.of(firstTrack));
        addTrackToQueue(driver, tracks.get(1), List.of(firstTrack, secondTrack));

        // Start playback
        checkPlayerButtonEnabled("skip_next", true);

        clickPlayerButton("skip_next");

        checkCurrentTrack(driver, firstTrack);
        checkPlaybackState(driver, true);
        checkQueue(driver, List.of(secondTrack));

        // Pause playback
        clickPlayerButton("pause");

        checkPlaybackState(driver, false);
        checkCurrentTrack(driver, firstTrack);

        // Resume playback
        clickPlayerButton("play_arrow");

        checkPlaybackState(driver, true);
        checkCurrentTrack(driver, firstTrack);

        // Advance to the next track
        clickPlayerButton("skip_next");

        checkCurrentTrack(driver, secondTrack);
        checkPlaybackState(driver, true);
        checkEmptyQueue(driver);

        // Return to the previous track
        checkPlayerButtonEnabled("skip_previous", true);

        clickPlayerButton("skip_previous");

        checkCurrentTrack(driver, firstTrack);
        checkPlaybackState(driver, true);

        closeRoom();
    }
}
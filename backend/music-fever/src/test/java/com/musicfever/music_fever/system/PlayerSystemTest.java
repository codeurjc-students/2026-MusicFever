package com.musicfever.music_fever.system;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Tag;
import org.openqa.selenium.Alert;
import org.openqa.selenium.By;
import org.openqa.selenium.TimeoutException;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class PlayerSystemTest {
    private static final String BASE_URL = "http://localhost:4200";
    private static final String PASSWORD = "test";
    private static final String PLAYLIST_TESTNAME = "Queue test playlist";

    protected WebDriver driver;
    protected WebDriverWait wait;

    private String username;
    private String userEmail;

    @BeforeEach
    void setUpTest() {
        // Create an independent user for each test
        username = "queue" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        userEmail = username + "@gmail.com";

        ChromeOptions chromeOptions = new ChromeOptions();
        chromeOptions.addArguments("--disable-notifications");
        chromeOptions.addArguments("--headless=new");
        chromeOptions.addArguments("--window-size=1920,1080");
        chromeOptions.setAcceptInsecureCerts(true);

        driver = new ChromeDriver(chromeOptions);
        driver.get(BASE_URL);
        wait = new WebDriverWait(driver, Duration.ofSeconds(120));
    }

    @AfterEach
    void closeTest() {
        if (driver != null) {
            driver.quit();
        }
    }

    // Private Methods
    private void register() {
        driver.get(BASE_URL + "/player");
        WebElement div = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.className("restricted-access"))
        );
        div.findElements(By.tagName("button")).get(1).click();

        // Fill in the registration form
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("register-form")));
        driver.findElement(By.id("username-input")).sendKeys(username);
        driver.findElement(By.id("email-input")).sendKeys(userEmail);
        List<WebElement> passwordInputs = driver.findElements(By.id("password-input"));
        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }

        // Register
        driver.findElement(By.id("register-button")).click();
        waitForPlayer();
    }

    private void waitForPlayer() {
        wait.until(ExpectedConditions.urlMatches(".*player$"));
        assertThat(driver.getCurrentUrl()).endsWith("player");
        wait.until(ExpectedConditions.visibilityOfElementLocated(
            By.tagName("app-player-component")
        ));
    }

    private void goToPlayer() {
        driver.get(BASE_URL + "/player");
        waitForPlayer();
    }

    private List<WebElement> searchPopularTracks() {
        // Search for RAYE through the top header
        WebElement searchInput = wait.until(ExpectedConditions.elementToBeClickable(
            By.cssSelector("app-top-header #search-input")
        ));

        searchInput.clear();
        searchInput.sendKeys("raye");
        driver.findElement(By.cssSelector("app-top-header #submit-search")).click();

        // Wait for the search results
        wait.until(ExpectedConditions.visibilityOfElementLocated(
            By.id("results")
        ));

        // Expand the search if no artists are found
        if (driver.findElements(By.cssSelector(".scroll-content app-artist-card")).isEmpty()) {
            wait.until(ExpectedConditions.elementToBeClickable(By.id("forceExternal"))).click();
        }

        // Select the first artist displayed
        try {
            WebElement artistCard = wait.until(
                ExpectedConditions.elementToBeClickable(
                    By.cssSelector(".scroll-content app-artist-card")
                )
            );

            artistCard.click();

        } catch (TimeoutException e) {
            throw e;
        }

        // Open the popular tracks tab
        WebElement popularTracksTab = wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//*[@role='tab' and normalize-space(.)='popular tracks']")
        ));

        popularTracksTab.click();

        // Get the tracks displayed in the active tab
        return wait.until(ExpectedConditions.visibilityOfAllElementsLocatedBy(
            By.cssSelector("mat-tab-group .mat-mdc-tab-body-active app-track-card")
        ));
    }

    private String getTrackName(WebElement trackCard) {
        return trackCard.findElement(By.id("main-name")).getText()
            .replaceFirst("^\\d+\\.\\s*", "").trim();
    }

    private void clickCardButton(WebElement trackCard, String icon) {
        WebElement button = trackCard.findElement(
            By.xpath(".//button[mat-icon[normalize-space(.)='" + icon + "']]")
        );
        wait.until(ExpectedConditions.elementToBeClickable(button)).click();
    }

    private void checkNotification(String message) {
        // Wait for the specific snackbar, not a previous notification
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
            By.cssSelector("mat-snack-bar-container"), message
        ));
        WebElement notification = driver.findElement(By.cssSelector("mat-snack-bar-container"));
        assertThat(notification.getText()).contains(message);
        // Dismiss the notification before the next action
        WebElement okButton = notification.findElement(By.xpath(".//button[normalize-space(.)='OK']"));
        okButton.click();
        wait.until(ExpectedConditions.stalenessOf(notification));
    }

    private void checkCurrentTrack(String trackName) {
        // Check the main player and the mini player
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
            By.cssSelector("app-player-component .info-frame .title"), trackName
        ));
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
            By.cssSelector("app-mini-player #song-name"), trackName
        ));
        WebElement playerTrack = driver.findElement(By.cssSelector("app-player-component .info-frame .title"));
        WebElement miniPlayerTrack = driver.findElement(By.cssSelector("app-mini-player #song-name"));
        assertThat(playerTrack.getText()).isEqualTo(trackName);
        assertThat(miniPlayerTrack.getText()).isEqualTo(trackName);
    }

    private List<String> loadQueueWithFourTracks() {
        searchPopularTracks();
        wait.until(ExpectedConditions.numberOfElementsToBeMoreThan(
            By.cssSelector("mat-tab-group .mat-mdc-tab-body-active app-track-card"), 4
        ));
        List<WebElement> tracks = driver.findElements(
            By.cssSelector("mat-tab-group .mat-mdc-tab-body-active app-track-card")
        );

        // Start playing a track so that all four subsequent tracks remain pending
        WebElement currentTrack = tracks.get(0);
        String currentTrackName = getTrackName(currentTrack);
        clickCardButton(currentTrack, "play_arrow");
        checkNotification("Playing " + currentTrackName);
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
            By.cssSelector("app-mini-player #song-name"), currentTrackName
        ));

        // Add two tracks to the end of the queue
        String firstTrack = getTrackName(tracks.get(1));
        String secondTrack = getTrackName(tracks.get(2));
        clickCardButton(tracks.get(1), "queue_music");
        checkNotification(firstTrack + " added to queue!");
        clickCardButton(tracks.get(2), "queue_music");
        checkNotification(secondTrack + " added to queue!");

        // Add two tracks immediately after the current track
        String thirdTrack = getTrackName(tracks.get(3));
        String fourthTrack = getTrackName(tracks.get(4));
        clickCardButton(tracks.get(3), "playlist_play");

        checkNotification(thirdTrack + " added next!");
        clickCardButton(tracks.get(4), "playlist_play");
        checkSimulationPopup();
        checkNotification(fourthTrack + " added next!");

        // The last track added as next must be the first pending track
        return List.of(fourthTrack, thirdTrack, firstTrack, secondTrack);
    }

    private void checkQueue(List<String> expectedTracks) {
        // Wait for the queue to contain the expected number of tracks
        List<WebElement> queueCards = wait.until(ExpectedConditions.numberOfElementsToBe(
            By.cssSelector("app-player app-track-card"), expectedTracks.size()
        ));
        List<String> actualTracks = new ArrayList<>();
        for (WebElement queueCard : queueCards) {
            actualTracks.add(getTrackName(queueCard));
        }
        assertThat(actualTracks).containsExactlyElementsOf(expectedTracks);
    }

    private void clickPlayerButton(String icon) {
        WebElement button = wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//app-player-component//button[mat-icon[normalize-space(.)='" + icon + "']]")
        ));
        button.click();
    }

    private void clickMiniPlayerNext() {
        WebElement button = wait.until(ExpectedConditions.elementToBeClickable(
            By.cssSelector("app-mini-player #actions-layout button:nth-of-type(2)")
        ));
        button.click();
    }

    private void clearQueue() {
        // Clear the pending tracks and accept the warning
        WebElement clearButton = wait.until(ExpectedConditions.elementToBeClickable(
            By.cssSelector("app-player .clear-queue-button")
        ));
        clearButton.click();
        Alert alert = wait.until(ExpectedConditions.alertIsPresent());
        assertThat(alert.getText()).isEqualTo("Are you sure you want to clear the queue?");
        alert.accept();

        // Check that the empty queue message is displayed
        WebElement emptyQueue = wait.until(ExpectedConditions.visibilityOfElementLocated(
            By.cssSelector("app-player .empty-queue")
        ));
        assertThat(emptyQueue.findElement(By.className("title")).getText()).isEqualTo("Empty queue!");
        checkQueue(List.of());
    }

    private List<String> createPlaylistWithTracks() {
        // Open the playlist editor after authentication
        WebElement createPlaylistButton = wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//button[contains(., 'Create Playlist')]")
        ));
        createPlaylistButton.click();
        wait.until(ExpectedConditions.urlContains("create-playlist"));
        WebElement nameInput = wait.until(ExpectedConditions.elementToBeClickable(
            By.cssSelector("mat-form-field input[required]")
        ));
        nameInput.sendKeys(PLAYLIST_TESTNAME);

        // Search for RAYE through the embedded search component
        WebElement searchInput = driver.findElement(By.cssSelector("app-search-component #search-input"));
        searchInput.sendKeys("raye");
        driver.findElement(By.cssSelector("app-search-component #submit-search")).click();
        
        // Select the first artist
        WebElement artistCard = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("app-search-component app-artist-card")
            )
        );

        artistCard.click();

        // Select the first album
        WebElement albumCard = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("app-search-component app-album-card")
            )
        );

        albumCard.click();

        // Wait for at least two tracks to be displayed
        List<WebElement> tracks = wait.until(
            ExpectedConditions.numberOfElementsToBeMoreThan(
                By.cssSelector("app-search-component app-track-card"), 1
            )
        );

        // Add two tracks to the playlist in order
        WebElement tracklist = driver.findElement(By.tagName("mat-panel-description"));
        String firstTrack = getTrackName(tracks.get(0));
        String secondTrack = getTrackName(tracks.get(1));
        clickCardButton(tracks.get(0), "library_add");
        wait.until(ExpectedConditions.textToBePresentInElement(tracklist, "1 tracks"));
        clickCardButton(tracks.get(1), "library_add");
        wait.until(ExpectedConditions.textToBePresentInElement(tracklist, "2 tracks"));

        // Check the tracks in the playlist editor
        driver.findElement(By.tagName("mat-expansion-panel-header")).click();
        List<WebElement> addedTracks = wait.until(ExpectedConditions.visibilityOfAllElementsLocatedBy(
            By.cssSelector("mat-expansion-panel app-track-card")
        ));
        assertThat(addedTracks).hasSize(2);
        assertThat(getTrackName(addedTracks.get(0))).isEqualTo(firstTrack);
        assertThat(getTrackName(addedTracks.get(1))).isEqualTo(secondTrack);

        // Save the playlist and return to the player page
        driver.findElement(By.xpath("//button[contains(., 'Create Playlist')]")).click();
        waitForPlayer();
        return List.of(firstTrack, secondTrack);
    }

    private WebElement getPersonalPlaylist() {
        // Open My Playlists and find the test playlist by its exact name
        wait.until(ExpectedConditions.elementToBeClickable(By.linkText("My Playlists"))).click();
        return wait.until(ExpectedConditions.visibilityOfElementLocated(
            By.xpath("//app-playlist-card[.//p[@id='main-name' and normalize-space(.)='" + PLAYLIST_TESTNAME + "']]")
        ));
    }

    private void deletePlaylist() {
        // Delete the playlist created during the test
        WebElement playlistCard = getPersonalPlaylist();
        clickCardButton(playlistCard, "edit");
        wait.until(ExpectedConditions.urlContains("modify"));
        WebElement deleteButton = wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//button[contains(., 'Delete Playlist')]")
        ));
        deleteButton.click();
        Alert alert = wait.until(ExpectedConditions.alertIsPresent());
        assertThat(alert.getText()).isEqualTo("Are you sure you want to delete \"" + PLAYLIST_TESTNAME + "\"?");
        alert.accept();
        waitForPlayer();
    }

    private void checkSimulationPopup() {
        WebDriverWait popupWait = new WebDriverWait(driver, Duration.ofSeconds(5));
        popupWait.pollingEvery(Duration.ofMillis(50));

        WebElement popup = popupWait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".simulation-popup[role='status']")));

        assertThat(popup.getText()).isEqualTo("Spotify unavailable. Playback without audio.");

        popupWait.until(ExpectedConditions.invisibilityOfElementLocated(By.className("simulation-popup")));
    }

    private void checkPlaybackState(boolean playing) {
        String icon = playing ? "pause" : "play_arrow";
        WebElement button = wait
            .until(ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//app-player-component//button[mat-icon[normalize-space(.)='" + icon + "']]")
            ));
        assertThat(button.isDisplayed()).isTrue();
    }

    // Tests
    @Test
    @Tag("system")
    void checkPlayer_whenUserNotRegistered() {
        // Navigate to the player without authentication
        driver.get(BASE_URL + "/player");
        WebElement div = wait.until(ExpectedConditions.visibilityOfElementLocated(
            By.className("restricted-access")
        ));

        // Check that the restricted access message is displayed
        assertThat(div.findElement(By.tagName("h3")).getText()).isEqualTo("Unlock this feature");
        List<WebElement> buttons = div.findElements(By.tagName("button"));
        assertThat(buttons).hasSize(2);
        assertThat(buttons.get(0).getText()).isEqualTo("Log in");
        assertThat(buttons.get(1).getText()).isEqualTo("Create account");
        assertThat(driver.findElements(By.tagName("app-player-component"))).isEmpty();
        assertThat(driver.findElements(By.cssSelector("app-player .empty-queue"))).isEmpty();
    }

    @Test
    @Tag("system")
    void playTrackThroughSearchFeature() {
        register();

        List<WebElement> tracks = searchPopularTracks();
        WebElement trackCard = tracks.get(0);
        String trackName = getTrackName(trackCard);
        assertThat(trackCard.findElements(By.tagName("button"))).hasSize(4);

        clickCardButton(trackCard, "play_arrow");

        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.cssSelector("app-mini-player #song-name"), trackName));
        assertThat(driver.findElement(By.cssSelector("app-mini-player #song-name")).getText()).isEqualTo(trackName);
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("app-mini-player mat-icon[fonticon='pause']")));

        // Check that the selected track persists
        goToPlayer();

        checkCurrentTrack(trackName);
        checkQueue(List.of());
    }

    @Test
    @Tag("system")
    void addTracksToQueueAndNextThroughSearchFeature() {
        register();

        // Add two tracks to the queue and two as next
        List<String> expectedTracks = loadQueueWithFourTracks();

        // Navigate to the player and check the order of the four pending tracks
        goToPlayer();
        checkQueue(expectedTracks);
    }

    @Test
    @Tag("system")
    void navigateThroughQueueAndClearQueue() {
        register();

        // Load the queue with four pending tracks
        List<String> expectedTracks = loadQueueWithFourTracks();

        goToPlayer();
        checkQueue(expectedTracks);

        // Play the next track from the main player
        clickPlayerButton("skip_next");

        checkCurrentTrack(expectedTracks.get(0));
        checkPlaybackState(true);
        checkQueue(expectedTracks.subList(1, 4));

        // Play the next track from the mini player
        clickMiniPlayerNext();

        checkCurrentTrack(expectedTracks.get(1));
        checkPlaybackState(true);
        checkQueue(expectedTracks.subList(2, 4));

        // Go back to the previous track
        clickPlayerButton("skip_previous");

        checkCurrentTrack(expectedTracks.get(0));
        checkPlaybackState(true);
        checkQueue(expectedTracks.subList(1, 4));

        // Clear the queue without stopping the current track
        clearQueue();

        checkCurrentTrack(expectedTracks.get(0));
        checkPlaybackState(true);

        assertThat(driver.findElements(By.cssSelector("app-mini-player mat-icon[fonticon='pause']"))).hasSize(1);
    }

    @Test
    @Tag("system")
    void playPlaylistAndCheckQueue() {
        register();

        // Create a playlist with two tracks
        List<String> playlistTracks = createPlaylistWithTracks();
        WebElement playlistCard = getPersonalPlaylist();
        assertThat(playlistCard.findElement(By.id("secondary-text")).getText()).isEqualTo("2 tracks");

        // Play the playlist from My Playlists
        clickCardButton(playlistCard, "play_arrow");

        // Check that the first track is playing and the second is in the queue
        checkCurrentTrack(playlistTracks.get(0));
        checkQueue(List.of(playlistTracks.get(1)));

        // Delete the test playlist
        deletePlaylist();
    }

    @Test
    @Tag("system")
    void playAndPauseTrackWithoutSpotify() {
        register();

        // Create and play a playlist
        List<String> playlistTracks = createPlaylistWithTracks();

        WebElement playlistCard = getPersonalPlaylist();

        clickCardButton(playlistCard, "play_arrow");

        checkCurrentTrack(playlistTracks.get(0));
        checkPlaybackState(true);
        checkQueue(List.of(playlistTracks.get(1)));

        // Pause playback
        clickPlayerButton("pause");

        checkPlaybackState(false);
        checkCurrentTrack(playlistTracks.get(0));
        checkQueue(List.of(playlistTracks.get(1)));

        // Resume playback
        clickPlayerButton("play_arrow");

        checkPlaybackState(true);
        checkCurrentTrack(playlistTracks.get(0));
        checkQueue(List.of(playlistTracks.get(1)));

        // Play the next track
        clickPlayerButton("skip_next");

        checkCurrentTrack(playlistTracks.get(1));
        checkPlaybackState(true);
        checkQueue(List.of());

        // Return to the previous track
        clickPlayerButton("skip_previous");

        checkCurrentTrack(playlistTracks.get(0));
        checkPlaybackState(true);
        checkQueue(List.of(playlistTracks.get(1)));

        deletePlaylist();
    }
}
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

import java.nio.file.Paths;
import java.time.Duration;
import java.util.List;

public class PlaylistSystemTest {
    private static final String BASE_URL = "http://localhost:4200";

    protected WebDriver driver;
    protected WebDriverWait wait;

    private static final String USERNAME = "playlistSystemTest";
    private static final String USER_EMAIL = "playlistsystem@gmail.com";
    private static final String PASSWORD = "test";

    private static final String PLAYLIST_TESTNAME = "Test playlist";
    private static final String DISCARD_TEST_NAME = "Discard test";

    @BeforeEach
    void setUpTest() {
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
    private void register(){
        driver.get(BASE_URL + "/player");
        WebElement div = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.className("restricted-access"))
        );
        WebElement button = div.findElements(By.tagName("button")).get(1);
        button.click();

        // On register page
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("register-form")));

        driver.findElement(By.id("username-input")).sendKeys(USERNAME);
        driver.findElement(By.id("email-input")).sendKeys(USER_EMAIL);

        List<WebElement> passwordInputs = driver.findElements(By.id("password-input"));
        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }

        // Register
        driver.findElement(By.id("register-button")).click();
    }

    private void login(){
        driver.get(BASE_URL + "/player");
        WebElement div = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.className("restricted-access"))
        );
        WebElement button = div.findElements(By.tagName("button")).get(0);
        button.click();
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("title")));

        // Change to log in with username
        WebElement modeLink = wait.until(d -> {
            WebElement element = d.findElement(By.id("mode-link"));

            return element.isDisplayed()
                && element.isEnabled()
                && element.getSize().getWidth() > 0
                && element.getSize().getHeight() > 0
                ? element : null;
        });
        modeLink.click();
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("username-input")));
        WebElement identificationInput = driver.findElement(By.id("username-input"));

        // Add credentials
        identificationInput.sendKeys(USERNAME);
        driver.findElement(By.id("password-input")).sendKeys(PASSWORD);

        // Log in
        driver.findElement(By.id("login-button")).click();
    }

    private void authenticate(){
        register();
        try {
            wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));
        } catch (TimeoutException e) {
            if (driver.getCurrentUrl().contains("register")){
                login();
            } else {
                throw e;
            }
        }
    }

    private void createPlaylist(){
        wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//button[contains(., 'Create Playlist')]")
        ));

        driver.get(BASE_URL + "/create-playlist");
        WebElement nameInput = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("mat-form-field input[required]")
            )
        );

        nameInput.sendKeys(PLAYLIST_TESTNAME);
        wait.until(ExpectedConditions.elementToBeClickable(
            By.xpath("//button[contains(., 'Create Playlist')]")
        )).click();
    }

    private String addTrackToPlaylist(WebElement tracklist) {
        // Add a track through embebed search
        WebElement searchInput = driver.findElement(
            By.cssSelector("app-search-component #search-input")
        );
        WebElement searchButton = driver.findElement(
            By.cssSelector("app-search-component #submit-search")
        );

        searchInput.sendKeys("raye");
        searchButton.click();

        WebElement artistCard = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("app-search-component app-artist-card")
            )
        );
        artistCard.click();

        WebElement albumCard = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("app-search-component app-album-card")
            )
        );
        albumCard.click();

        WebElement trackCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("app-search-component app-track-card")
            )
        );

        String trackName = trackCard.findElement(By.id("main-name")).getText();

        assertThat(trackCard.findElements(By.tagName("button"))).hasSize(1);
        WebElement addButton = trackCard.findElement(By.id("main-button"));
        assertThat(addButton.findElement(By.tagName("mat-icon")).getText()).isEqualTo("library_add");
        addButton.click();

        wait.until(ExpectedConditions.textToBePresentInElement(tracklist, "1 tracks"));
        assertThat(tracklist.getText()).isEqualTo("1 tracks");
        return trackName;
    }

    private void discardChanges() {
        WebElement discardButton = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(., 'Discard Changes')]")
            )
        );
        discardButton.click();

        // Accept the warning
        Alert alert = wait.until(ExpectedConditions.alertIsPresent());
        assertThat(alert.getText())
            .isEqualTo("Are you sure you want to discard your changes?");
        alert.accept();
    }

    private void deletePlaylist(String name) {
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));

        // Delete Playlist
        WebElement playlistCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//app-playlist-card[contains(., '" + name + "')]")
            )
        );

        WebElement editButton = playlistCard.findElement(
            By.xpath(".//button[mat-icon[normalize-space(.)='edit']]")
        );
        editButton.click();

        WebElement deletePlaylistButton = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(., 'Delete Playlist')]")
            )
        );
        deletePlaylistButton.click();

        Alert alert = wait.until(ExpectedConditions.alertIsPresent());
        assertThat(alert.getText()).isEqualTo("Are you sure you want to delete \"" + name + "\"?");
        alert.accept();

        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));

        // Check if it is deleted
        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/player");
        wait.until(ExpectedConditions.invisibilityOfElementLocated(
            By.xpath("//app-playlist-card[contains(., '" + name + "')]")
        ));

        assertThat(driver.findElements(
            By.xpath("//app-playlist-card[contains(., '" + name + "')]")
        )).isEmpty();
    }
    
    // Tests
    @Test
    @Tag("system")
    void checkPlaylistEditor_whenUserNotRegistered(){
        driver.get(BASE_URL + "/create-playlist");
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.className("restricted-access")));

        WebElement div = driver.findElement(By.className("restricted-access"));

        WebElement title = div.findElement(By.tagName("h3"));
        assertThat(title.getText()).containsIgnoringCase("Unlock this feature");

        List<WebElement> buttons = div.findElements(By.tagName("button"));
        assertThat(buttons).hasSize(2);
        assertThat(buttons.get(0).getText()).isEqualTo("Log in");
        assertThat(buttons.get(1).getText()).isEqualTo("Create account");
    }

    @Test
    @Tag("system")
    void checkPlaylistLayoutOnPlayerPage(){
        authenticate();
        assertThat(driver.getCurrentUrl()).contains("player");

        // Navigate to My Playlist
        wait.until(ExpectedConditions.elementToBeClickable(
            By.linkText("My Playlists")
        )).click();

        WebElement emptyDisplay = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.className("empty-display"))
        );

        assertThat(emptyDisplay.getText())
            .isEqualTo("You haven't created any playlists yet");

        // Navigate to Music Fever Playlists
        wait.until(ExpectedConditions.elementToBeClickable(
            By.linkText("Music Fever Playlists")
        )).click();

        if (driver.findElements(By.tagName("app-playlist-card")).isEmpty()) {
            emptyDisplay = wait.until(
                ExpectedConditions.visibilityOfElementLocated(By.className("empty-display"))
            );

            assertThat(emptyDisplay.getText()).isEqualTo("No playlists available");
        }

        // Navigate back to My Playlists
        wait.until(ExpectedConditions.elementToBeClickable(
            By.linkText("My Playlists")
        )).click();

        // Create a playlist
        createPlaylist();

        // Check the new playlist
        wait.until(ExpectedConditions.elementToBeClickable(
            By.linkText("My Playlists")
        )).click();

        List<WebElement> playlists = wait.until(
            ExpectedConditions.visibilityOfAllElementsLocatedBy(
                By.tagName("app-playlist-card")
            )
        );

        assertThat(playlists).hasSize(1);
        assertThat(playlists.get(0).getText()).contains(PLAYLIST_TESTNAME);

        // Delete the new playlist
        deletePlaylist(PLAYLIST_TESTNAME);
    }

    @Test 
    @Tag("system")
    void createPlaylist_withTracks_andDeletePlaylist(){
        authenticate();
        assertThat(driver.getCurrentUrl()).endsWith("player");

        WebElement createPlaylistButton = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(., 'Create Playlist')]")
            )
        );
        createPlaylistButton.click();

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/create-playlist");

        WebElement nameInput = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("mat-form-field input[required]")
            )
        );

        WebElement descriptionInput = driver.findElement(
            By.cssSelector("mat-form-field textarea")
        );

        WebElement tracklist = driver.findElement(
            By.tagName("mat-panel-description")
        );

        assertThat(nameInput.getDomProperty("value")).isEmpty();
        assertThat(descriptionInput.getDomProperty("value")).isEmpty();
        assertThat(tracklist.getText()).isEqualTo("0 tracks");

        nameInput.sendKeys(PLAYLIST_TESTNAME);
        descriptionInput.sendKeys("This is a test playlist");

        WebElement image = driver.findElement(By.cssSelector("img[alt='Playlist cover image']"));
        WebElement photoInput = driver.findElement(By.cssSelector("input[type='file']"));

        String originalSrc = image.getDomProperty("src");
        String imagePath = Paths.get("src/test/resources/test_image.jpg").toAbsolutePath().toString();
        photoInput.sendKeys(imagePath);

        wait.until(ExpectedConditions.not(
            ExpectedConditions.attributeToBe(image, "src", originalSrc)
        ));

        assertThat(image.getDomProperty("src"))
                .isNotEqualTo(originalSrc)
                .startsWith("data:image/");

        String trackName = addTrackToPlaylist(tracklist);

        // Check if track is displayed in tracklist
        WebElement tracklistHeader = driver.findElement(By.tagName("mat-expansion-panel-header"));
        tracklistHeader.click();

        WebElement addedTrack = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("mat-expansion-panel app-track-card")
            )
        );

        assertThat(addedTrack.findElement(By.id("main-name")).getText()).isEqualTo(trackName);
        assertThat(addedTrack.findElements(By.tagName("button"))).hasSize(1);

        // Delete track from tracklist
        WebElement deleteButton = addedTrack.findElement(By.id("main-button"));
        assertThat(deleteButton.findElement(By.tagName("mat-icon")).getText()).isEqualTo("delete");
        deleteButton.click();

        wait.until(ExpectedConditions.textToBePresentInElement(tracklist, "0 tracks"));
        assertThat(tracklist.getText()).isEqualTo("0 tracks");
        assertThat(driver.findElements(By.cssSelector("mat-expansion-panel app-track-card"))).isEmpty();

        // Save playlist
        WebElement createButton = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(., 'Create Playlist')]")
            )
        );

        createButton.click();

        // Back to player with new playlist displayed
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/player");

        WebElement myPlaylistsTab = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//a[contains(., 'My Playlists')]")
            )
        );

        myPlaylistsTab.click();

        WebElement createdPlaylist = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//app-playlist-card[contains(., '" + PLAYLIST_TESTNAME + "')]")
            )
        );

        assertThat(createdPlaylist.getText()).contains(PLAYLIST_TESTNAME);

        // Delete Playlist
        deletePlaylist(PLAYLIST_TESTNAME);
    }

    @Test 
    @Tag("system")
    void createPlaylist_discardChanges_thenNothingChanges(){
        authenticate();
        assertThat(driver.getCurrentUrl()).endsWith("player");

        // Create playlist and discard changes
        WebElement createPlaylistButton = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(., 'Create Playlist')]")
            )
        );
        createPlaylistButton.click();

        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/create-playlist");

        WebElement nameInput = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("mat-form-field input[required]")
            )
        );
        nameInput.sendKeys(PLAYLIST_TESTNAME);

        discardChanges();

        // Check that no playlist has been added
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));
        assertThat(driver.getCurrentUrl()).isEqualTo(BASE_URL + "/player");

        assertThat(driver.findElements(
            By.xpath("//app-playlist-card[contains(., '" + DISCARD_TEST_NAME + "')]")
        )).isEmpty();
    }

    @Test 
    @Tag("system")
    void modifyPlaylist(){
        authenticate();
        wait.until(ExpectedConditions.urlMatches(".*player$"));
        createPlaylist();
        wait.until(ExpectedConditions.urlMatches(".*player$"));

        // Modify Playlist
        WebElement playlistCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//app-playlist-card[contains(., '" + PLAYLIST_TESTNAME + "')]")
            )
        );

        WebElement editButton = playlistCard.findElement(
            By.xpath(".//button[mat-icon[normalize-space(.)='edit']]")
        );
        editButton.click();

        wait.until(ExpectedConditions.urlContains("modify"));
        assertThat(driver.getCurrentUrl()).contains("modify");

        WebElement nameInput = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("mat-form-field input[required]")
            )
        );
        nameInput.clear();
        nameInput.sendKeys("New name");

        WebElement tracklist = driver.findElement(
            By.tagName("mat-panel-description")
        );
        addTrackToPlaylist(tracklist);

        WebElement saveButton = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(., 'Update Playlist')]")
            )
        );
        saveButton.click();

        // Check playlist is changed
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));

        WebElement changedCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//app-playlist-card[contains(., 'New name')]")
            )
        );
        assertThat(changedCard.findElement(By.id("main-name")).getText()).isEqualTo("New name");

        deletePlaylist("New name");
    }

    @Test 
    @Tag("system")
    void modifyPlaylist_discardChanges_thenNothingHappens(){
        authenticate();
        wait.until(ExpectedConditions.urlMatches(".*player$"));
        createPlaylist();
        wait.until(ExpectedConditions.urlMatches(".*player$"));

        // Modify Playlist
        WebElement playlistCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//app-playlist-card[contains(., '" + PLAYLIST_TESTNAME + "')]")
            )
        );

        WebElement editButton = playlistCard.findElement(
            By.xpath(".//button[mat-icon[normalize-space(.)='edit']]")
        );
        editButton.click();

        wait.until(ExpectedConditions.urlContains("modify"));
        assertThat(driver.getCurrentUrl()).contains("modify");

        WebElement nameInput = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("mat-form-field input[required]")
            )
        );
        nameInput.clear();
        nameInput.sendKeys("New name");

        discardChanges();

        // Check nothing has changed
        wait.until(ExpectedConditions.urlToBe(BASE_URL + "/player"));

        WebElement changedCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//app-playlist-card[contains(., '" + PLAYLIST_TESTNAME +"')]")
            )
        );
        assertThat(changedCard.findElement(By.id("main-name")).getText()).isEqualTo(PLAYLIST_TESTNAME);

        deletePlaylist(PLAYLIST_TESTNAME);
    }

    @Test 
    @Tag("system")
    void addTrackThroughSearchFeature(){
        authenticate();
        assertThat(driver.getCurrentUrl()).endsWith("player");
        createPlaylist();

        // Search track through the search feature
        WebElement searchInput = driver.findElement(By.cssSelector("app-top-header #search-input"));
        WebElement searchButton = driver.findElement(By.cssSelector("app-top-header #submit-search"));

        searchInput.sendKeys("raye");
        searchButton.click();

        WebElement artistCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.tagName("app-artist-card")
            )
        );
        artistCard.click();

        WebElement popularTracksTab = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//*[@role='tab' and normalize-space(.)='popular tracks']")
            )
        );
        popularTracksTab.click();

        WebElement trackCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("mat-tab-group app-track-card")
            )
        );

        String trackName = trackCard.findElement(By.id("main-name")).getText();
        assertThat(trackCard.findElements(By.tagName("button"))).hasSize(4);

        WebElement addToPlaylistButton = trackCard.findElement(
            By.xpath(".//button[mat-icon[normalize-space(.)='playlist_add']]")
        );
        addToPlaylistButton.click();

        WebElement playlistOption = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//button[contains(@class, 'playlist-option') and normalize-space(.)='" + PLAYLIST_TESTNAME + "']")
            )
        );
        assertThat(playlistOption.getText()).isEqualTo(PLAYLIST_TESTNAME);
        playlistOption.click();

        WebElement notification = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("mat-snack-bar-container")
            )
        );
        assertThat(notification.getText()).contains("added to " + PLAYLIST_TESTNAME);

        driver.get(BASE_URL + "/player");
        WebElement myPlaylistsTab = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.xpath("//a[contains(., 'My Playlists')]")
            )
        );
        myPlaylistsTab.click();

        WebElement playlistCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//app-playlist-card[.//p[@id='main-name' and normalize-space(.)='" + PLAYLIST_TESTNAME + "']]")
            )
        );
        assertThat(playlistCard.findElement(By.id("secondary-text")).getText()).isEqualTo("1 tracks");

        WebElement editButton = playlistCard.findElement(
            By.xpath(".//button[mat-icon[normalize-space(.)='edit']]")
        );
        editButton.click();

        wait.until(ExpectedConditions.urlContains("/modify"));
        assertThat(driver.getCurrentUrl()).contains("/modify");

        WebElement tracklistHeader = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.tagName("mat-expansion-panel-header")
            )
        );
        tracklistHeader.click();

        WebElement addedTrack = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("mat-expansion-panel app-track-card")
            )
        );

        assertThat(addedTrack.findElement(By.id("main-name"))
            .getText()
            .equals(trackName));

        discardChanges();
        deletePlaylist(PLAYLIST_TESTNAME);
    }
}

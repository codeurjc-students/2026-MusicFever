package com.musicfever.music_fever.system;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Tag;

import org.openqa.selenium.Alert;
import org.openqa.selenium.By;
import org.openqa.selenium.ElementClickInterceptedException;
import org.openqa.selenium.StaleElementReferenceException;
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
import java.util.UUID;

public class PlaylistSystemTest {

    private static final String BASE_URL = "http://localhost:4200";

    protected WebDriver driver;
    protected WebDriverWait wait;

    private String username;
    private String userEmail;

    private static final String PASSWORD = "test";

    private static final String PLAYLIST_TESTNAME = "Test playlist";
    private static final String DISCARD_TEST_NAME = "Discard test";
    private static final String UPDATED_PLAYLIST_NAME = "New name";

    private static final By CREATE_PLAYLIST_BUTTON =
        By.xpath("//button[contains(., 'Create Playlist')]");

    private static final By NAME_INPUT =
        By.cssSelector("mat-form-field input[required]");

    private static final By TRACKLIST_COUNT =
        By.tagName("mat-panel-description");

    private static final By MY_PLAYLISTS_TAB =
        By.linkText("My Playlists");

    private static final By EMPTY_DISPLAY =
        By.className("empty-display");

    @BeforeEach
    void setUpTest() {

        // Generate an independent user for each test
        String suffix = UUID.randomUUID()
            .toString()
            .substring(0, 8);

        username = "playlist" + suffix;
        userEmail = username + "@gmail.com";

        ChromeOptions chromeOptions = new ChromeOptions();

        chromeOptions.addArguments("--disable-notifications");
        chromeOptions.addArguments("--headless=new");
        chromeOptions.addArguments("--window-size=1920,1080");
        chromeOptions.setAcceptInsecureCerts(true);

        driver = new ChromeDriver(chromeOptions);

        wait = new WebDriverWait(
            driver,
            Duration.ofSeconds(120)
        );

        driver.get(BASE_URL);
    }

    @AfterEach
    void closeTest() {
        if (driver != null) {
            driver.quit();
        }
    }

    /* Test helpers */

    private void clickWhenReady(By locator) {

        wait.until(d -> {
            try {
                WebElement element =
                    ExpectedConditions.elementToBeClickable(locator)
                        .apply(d);

                if (element == null) {
                    return false;
                }

                element.click();

                return true;

            } catch (
                StaleElementReferenceException |
                ElementClickInterceptedException e
            ) {
                return false;
            }
        });
    }

    private void waitForExactText(By locator, String expectedText) {
        wait.until(d -> {
            try {
                WebElement element = d.findElement(locator);

                return element.isDisplayed() &&
                    expectedText.equals(element.getText());

            } catch (StaleElementReferenceException e) {
                return false;
            }
        });
    }

    private String playlistCardXpath(String name) {

        return "//app-playlist-card[" +
            ".//*[@id='main-name' and normalize-space(.)='" +
            name +
            "']]";
    }

    private By playlistCardLocator(String name) {
        return By.xpath(playlistCardXpath(name));
    }

    private By playlistEditButtonLocator(String name) {

        return By.xpath(
            playlistCardXpath(name) +
            "//button[mat-icon[normalize-space(.)='edit']]"
        );
    }

    private void openMyPlaylists() {

        wait.until(
            ExpectedConditions.urlToBe(BASE_URL + "/player")
        );

        clickWhenReady(MY_PLAYLISTS_TAB);
    }

    private void waitForEmptyPlaylists() {

        wait.until(
            ExpectedConditions.textToBePresentInElementLocated(
                EMPTY_DISPLAY,
                "You haven't created any playlists yet"
            )
        );
    }

    private void waitForTrackCount(int count) {
        waitForExactText(TRACKLIST_COUNT, count + " tracks");
    }

    private String selectTrack(
        By cardLocator,
        String icon,
        int expectedButtons
    ) {

        return wait.until(d -> {
            try {
                WebElement trackCard = d.findElement(cardLocator);

                if (!trackCard.isDisplayed()) {
                    return null;
                }

                WebElement addButton = trackCard.findElement(
                    By.xpath(
                        ".//button[mat-icon[normalize-space(.)='" +
                        icon +
                        "']]"
                    )
                );

                if (!addButton.isDisplayed() ||
                    !addButton.isEnabled()) {

                    return null;
                }

                String trackName = trackCard
                    .findElement(By.id("main-name"))
                    .getText();

                if (trackName.isBlank()) {
                    return null;
                }

                assertThat(
                    trackCard.findElements(By.tagName("button"))
                ).hasSize(expectedButtons);

                assertThat(
                    addButton.findElement(By.tagName("mat-icon"))
                        .getText()
                ).isEqualTo(icon);

                addButton.click();

                return trackName;

            } catch (
                StaleElementReferenceException |
                ElementClickInterceptedException e
            ) {
                return null;
            }
        });
    }

    /* Authentication */

    private void register() {

        driver.get(BASE_URL + "/player");

        wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.className("restricted-access")
            )
        );

        clickWhenReady(
            By.xpath(
                "//*[contains(@class, 'restricted-access')]" +
                "//button[normalize-space(.)='Create account']"
            )
        );

        wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.id("register-form")
            )
        );

        driver.findElement(By.id("username-input"))
            .sendKeys(username);

        driver.findElement(By.id("email-input"))
            .sendKeys(userEmail);

        List<WebElement> passwordInputs = driver.findElements(
            By.id("password-input")
        );

        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }

        clickWhenReady(By.id("register-button"));
    }

    private void authenticate() {

        register();

        wait.until(
            ExpectedConditions.urlToBe(BASE_URL + "/player")
        );

        wait.until(
            ExpectedConditions.invisibilityOfElementLocated(
                By.className("restricted-access")
            )
        );

        wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                MY_PLAYLISTS_TAB
            )
        );
    }

    /* Playlist helpers */

    private void createPlaylist() {

        clickWhenReady(CREATE_PLAYLIST_BUTTON);

        wait.until(
            ExpectedConditions.urlToBe(
                BASE_URL + "/create-playlist"
            )
        );

        WebElement nameInput = wait.until(
            ExpectedConditions.elementToBeClickable(NAME_INPUT)
        );

        nameInput.sendKeys(PLAYLIST_TESTNAME);

        clickWhenReady(CREATE_PLAYLIST_BUTTON);

        wait.until(
            ExpectedConditions.urlToBe(BASE_URL + "/player")
        );

        openMyPlaylists();

        wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                playlistCardLocator(PLAYLIST_TESTNAME)
            )
        );
    }

    private String addTrackToPlaylist() {

        // Search through embedded search
        WebElement searchInput = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("app-search-component #search-input")
            )
        );

        searchInput.clear();
        searchInput.sendKeys("raye");

        clickWhenReady(
            By.cssSelector("app-search-component #submit-search")
        );

        clickWhenReady(
            By.cssSelector("app-search-component app-artist-card")
        );

        clickWhenReady(
            By.cssSelector("app-search-component app-album-card")
        );

        String trackName = selectTrack(
            By.cssSelector("app-search-component app-track-card"),
            "library_add",
            1
        );

        waitForTrackCount(1);

        return trackName;
    }

    private void discardChanges() {

        clickWhenReady(
            By.xpath("//button[contains(., 'Discard Changes')]")
        );

        Alert alert = wait.until(
            ExpectedConditions.alertIsPresent()
        );

        assertThat(alert.getText()).isEqualTo(
            "Are you sure you want to discard your changes?"
        );

        alert.accept();

        wait.until(
            ExpectedConditions.urlToBe(BASE_URL + "/player")
        );
    }

    private void deletePlaylist(String name) {

        openMyPlaylists();

        wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                playlistCardLocator(name)
            )
        );

        clickWhenReady(
            playlistEditButtonLocator(name)
        );

        wait.until(
            ExpectedConditions.urlContains("modify")
        );

        clickWhenReady(
            By.xpath("//button[contains(., 'Delete Playlist')]")
        );

        Alert alert = wait.until(
            ExpectedConditions.alertIsPresent()
        );

        assertThat(alert.getText()).isEqualTo(
            "Are you sure you want to delete \"" + name + "\"?"
        );

        alert.accept();

        wait.until(
            ExpectedConditions.urlToBe(BASE_URL + "/player")
        );

        openMyPlaylists();

        // Wait until the updated playlist list is loaded
        waitForEmptyPlaylists();

        wait.until(
            ExpectedConditions.invisibilityOfElementLocated(
                playlistCardLocator(name)
            )
        );

        assertThat(
            driver.findElements(playlistCardLocator(name))
        ).isEmpty();
    }

    /* Tests */

    @Test
    @Tag("system")
    void checkPlaylistEditor_whenUserNotRegistered() {

        driver.get(BASE_URL + "/create-playlist");

        WebElement div = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.className("restricted-access")
            )
        );

        WebElement title = div.findElement(By.tagName("h3"));

        assertThat(title.getText())
            .containsIgnoringCase("Unlock this feature");

        List<WebElement> buttons = div.findElements(
            By.tagName("button")
        );

        assertThat(buttons).hasSize(2);

        assertThat(buttons.get(0).getText()).isEqualTo("Log in");
        assertThat(buttons.get(1).getText()).isEqualTo("Create account");
    }

    @Test
    @Tag("system")
    void checkPlaylistLayoutOnPlayerPage() {

        authenticate();

        assertThat(driver.getCurrentUrl()).contains("player");

        // Navigate to My Playlists
        openMyPlaylists();

        waitForEmptyPlaylists();

        // Navigate to Music Fever Playlists
        clickWhenReady(
            By.linkText("Music Fever Playlists")
        );

        wait.until(
            ExpectedConditions.or(
                ExpectedConditions.visibilityOfElementLocated(
                    By.tagName("app-playlist-card")
                ),
                ExpectedConditions.textToBePresentInElementLocated(
                    EMPTY_DISPLAY,
                    "No playlists available"
                )
            )
        );

        // Navigate back to My Playlists
        openMyPlaylists();

        waitForEmptyPlaylists();

        // Create a playlist
        createPlaylist();

        List<WebElement> playlists = wait.until(
            ExpectedConditions.visibilityOfAllElementsLocatedBy(
                By.tagName("app-playlist-card")
            )
        );

        assertThat(playlists).hasSize(1);

        assertThat(playlists.get(0).getText())
            .contains(PLAYLIST_TESTNAME);

        // Delete the new playlist
        deletePlaylist(PLAYLIST_TESTNAME);
    }

    @Test
    @Tag("system")
    void createPlaylist_withTracks_andDeletePlaylist() {

        authenticate();

        assertThat(driver.getCurrentUrl()).endsWith("player");

        clickWhenReady(CREATE_PLAYLIST_BUTTON);

        wait.until(
            ExpectedConditions.urlToBe(
                BASE_URL + "/create-playlist"
            )
        );

        WebElement nameInput = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                NAME_INPUT
            )
        );

        WebElement descriptionInput = driver.findElement(
            By.cssSelector("mat-form-field textarea")
        );

        assertThat(nameInput.getDomProperty("value")).isEmpty();

        assertThat(descriptionInput.getDomProperty("value"))
            .isEmpty();

        waitForTrackCount(0);

        nameInput.sendKeys(PLAYLIST_TESTNAME);

        descriptionInput.sendKeys(
            "This is a test playlist"
        );

        // Upload cover image
        By imageLocator = By.cssSelector(
            "img[alt='Playlist cover image']"
        );

        WebElement image = driver.findElement(imageLocator);

        WebElement photoInput = driver.findElement(
            By.cssSelector("input[type='file']")
        );

        String originalSrc = image.getDomProperty("src");

        String imagePath = Paths.get(
            "src/test/resources/test_image.jpg"
        ).toAbsolutePath().toString();

        photoInput.sendKeys(imagePath);

        wait.until(d -> {
            try {
                String src = d.findElement(imageLocator)
                    .getDomProperty("src");

                return src != null &&
                    !src.equals(originalSrc) &&
                    src.startsWith("data:image/");

            } catch (StaleElementReferenceException e) {
                return false;
            }
        });

        String updatedSrc = driver.findElement(imageLocator)
            .getDomProperty("src");

        assertThat(updatedSrc)
            .isNotEqualTo(originalSrc)
            .startsWith("data:image/");

        String trackName = addTrackToPlaylist();

        // Check the track is displayed in tracklist
        clickWhenReady(
            By.tagName("mat-expansion-panel-header")
        );

        By addedTrackLocator = By.cssSelector(
            "mat-expansion-panel app-track-card"
        );

        WebElement addedTrack = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                addedTrackLocator
            )
        );

        assertThat(
            addedTrack.findElement(By.id("main-name")).getText()
        ).isEqualTo(trackName);

        assertThat(
            addedTrack.findElements(By.tagName("button"))
        ).hasSize(1);

        // Delete track from tracklist
        WebElement deleteButton = addedTrack.findElement(
            By.id("main-button")
        );

        assertThat(
            deleteButton.findElement(By.tagName("mat-icon"))
                .getText()
        ).isEqualTo("delete");

        clickWhenReady(
            By.cssSelector(
                "mat-expansion-panel app-track-card #main-button"
            )
        );

        waitForTrackCount(0);

        wait.until(
            ExpectedConditions.invisibilityOfElementLocated(
                addedTrackLocator
            )
        );

        assertThat(
            driver.findElements(addedTrackLocator)
        ).isEmpty();

        // Save playlist
        clickWhenReady(CREATE_PLAYLIST_BUTTON);

        wait.until(
            ExpectedConditions.urlToBe(BASE_URL + "/player")
        );

        openMyPlaylists();

        WebElement createdPlaylist = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                playlistCardLocator(PLAYLIST_TESTNAME)
            )
        );

        assertThat(createdPlaylist.getText())
            .contains(PLAYLIST_TESTNAME);

        // Delete playlist
        deletePlaylist(PLAYLIST_TESTNAME);
    }

    @Test
    @Tag("system")
    void createPlaylist_discardChanges_thenNothingChanges() {

        authenticate();

        assertThat(driver.getCurrentUrl()).endsWith("player");

        clickWhenReady(CREATE_PLAYLIST_BUTTON);

        wait.until(
            ExpectedConditions.urlToBe(
                BASE_URL + "/create-playlist"
            )
        );

        WebElement nameInput = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                NAME_INPUT
            )
        );

        nameInput.sendKeys(DISCARD_TEST_NAME);

        discardChanges();

        openMyPlaylists();

        waitForEmptyPlaylists();

        assertThat(
            driver.findElements(
                playlistCardLocator(DISCARD_TEST_NAME)
            )
        ).isEmpty();
    }

    @Test
    @Tag("system")
    void modifyPlaylist() {

        authenticate();

        createPlaylist();

        // Modify playlist
        clickWhenReady(
            playlistEditButtonLocator(PLAYLIST_TESTNAME)
        );

        wait.until(
            ExpectedConditions.urlContains("modify")
        );

        WebElement nameInput = wait.until(
            ExpectedConditions.elementToBeClickable(NAME_INPUT)
        );

        nameInput.clear();
        nameInput.sendKeys(UPDATED_PLAYLIST_NAME);

        addTrackToPlaylist();

        clickWhenReady(
            By.xpath("//button[contains(., 'Update Playlist')]")
        );

        // Check playlist is changed
        wait.until(
            ExpectedConditions.urlToBe(BASE_URL + "/player")
        );

        openMyPlaylists();

        WebElement changedCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                playlistCardLocator(UPDATED_PLAYLIST_NAME)
            )
        );

        assertThat(
            changedCard.findElement(By.id("main-name")).getText()
        ).isEqualTo(UPDATED_PLAYLIST_NAME);

        waitForExactText(
            By.xpath(
                playlistCardXpath(UPDATED_PLAYLIST_NAME) +
                "//*[contains(@class, 'secondary-text')]"
            ),
            "1 tracks"
        );

        assertThat(
            driver.findElements(
                playlistCardLocator(PLAYLIST_TESTNAME)
            )
        ).isEmpty();

        deletePlaylist(UPDATED_PLAYLIST_NAME);
    }

    @Test
    @Tag("system")
    void modifyPlaylist_discardChanges_thenNothingHappens() {

        authenticate();

        createPlaylist();

        // Modify playlist
        clickWhenReady(
            playlistEditButtonLocator(PLAYLIST_TESTNAME)
        );

        wait.until(
            ExpectedConditions.urlContains("modify")
        );

        WebElement nameInput = wait.until(
            ExpectedConditions.elementToBeClickable(NAME_INPUT)
        );

        nameInput.clear();
        nameInput.sendKeys(UPDATED_PLAYLIST_NAME);

        discardChanges();

        openMyPlaylists();

        WebElement changedCard = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                playlistCardLocator(PLAYLIST_TESTNAME)
            )
        );

        assertThat(
            changedCard.findElement(By.id("main-name")).getText()
        ).isEqualTo(PLAYLIST_TESTNAME);

        assertThat(
            driver.findElements(
                playlistCardLocator(UPDATED_PLAYLIST_NAME)
            )
        ).isEmpty();

        deletePlaylist(PLAYLIST_TESTNAME);
    }

    @Test
    @Tag("system")
    void addTrackThroughSearchFeature() {

        authenticate();

        createPlaylist();

        // Search track through the search feature
        WebElement searchInput = wait.until(
            ExpectedConditions.elementToBeClickable(
                By.cssSelector("app-top-header #search-input")
            )
        );

        searchInput.clear();
        searchInput.sendKeys("raye");

        clickWhenReady(
            By.cssSelector("app-top-header #submit-search")
        );

        clickWhenReady(
            By.tagName("app-artist-card")
        );

        clickWhenReady(
            By.xpath(
                "//*[@role='tab' and " +
                "normalize-space(.)='popular tracks']"
            )
        );

        String trackName = selectTrack(
            By.cssSelector("mat-tab-group app-track-card"),
            "playlist_add",
            4
        );

        By playlistOptionLocator = By.xpath(
            "//button[contains(@class, 'playlist-option')" +
            " and normalize-space(.)='" +
            PLAYLIST_TESTNAME +
            "']"
        );

        WebElement playlistOption = wait.until(
            ExpectedConditions.elementToBeClickable(
                playlistOptionLocator
            )
        );

        assertThat(playlistOption.getText())
            .isEqualTo(PLAYLIST_TESTNAME);

        clickWhenReady(playlistOptionLocator);

        // Wait for the specific success notification
        wait.until(
            ExpectedConditions.textToBePresentInElementLocated(
                By.cssSelector("mat-snack-bar-container"),
                "added to " + PLAYLIST_TESTNAME
            )
        );

        driver.get(BASE_URL + "/player");

        openMyPlaylists();

        // Wait for the updated track count
        By trackCountLocator = By.xpath(
            playlistCardXpath(PLAYLIST_TESTNAME) +
            "//*[contains(@class, 'secondary-text')]"
        );

        waitForExactText(
            trackCountLocator,
            "1 tracks"
        );

        assertThat(
            driver.findElement(trackCountLocator).getText()
        ).isEqualTo("1 tracks");

        clickWhenReady(
            playlistEditButtonLocator(PLAYLIST_TESTNAME)
        );

        wait.until(
            ExpectedConditions.urlContains("/modify")
        );

        waitForTrackCount(1);

        clickWhenReady(
            By.tagName("mat-expansion-panel-header")
        );

        WebElement addedTrack = wait.until(
            ExpectedConditions.visibilityOfElementLocated(
                By.cssSelector("mat-expansion-panel app-track-card")
            )
        );

        assertThat(
            addedTrack.findElement(By.id("main-name")).getText()
        ).isEqualTo(trackName);

        discardChanges();

        deletePlaylist(PLAYLIST_TESTNAME);
    }
}
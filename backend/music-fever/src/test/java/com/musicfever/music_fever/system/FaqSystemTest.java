package com.musicfever.music_fever.system;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.openqa.selenium.By;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.StaleElementReferenceException;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

public class FaqSystemTest {
    private static final String BASE_URL = "http://localhost:4200";
    private static final String PASSWORD = "TestPassword123!";

    private static final String ADMIN_USERNAME = "faq-test-admin";
    private static final String ADMIN_EMAIL = "faq-test-admin@example.com";
    private static final String ADMIN_PASSWORD = "FaqTest123!";

    private static final String ANSWER = "This is a test FAQ answer.";
    private static final String MODIFIED_ANSWER = "This is the modified FAQ answer.";

    protected WebDriver driver;
    protected WebDriverWait wait;

    private WebDriver adminDriver;
    private String question;
    private String modifiedQuestion;

    private final List<WebDriver> drivers = new ArrayList<>();

    @BeforeEach
    void setUpTest() {
        driver = createDriver();
        wait = getWait(driver);

        question = "Test FAQ " + UUID.randomUUID();
        modifiedQuestion = question + " modified";
    }

    @AfterEach
    void closeTest() {
        try {
            if (adminDriver != null) {
                cleanTestFaqs();
            }
        } finally {
            for (WebDriver webDriver : drivers) {
                if (webDriver != null) {
                    webDriver.quit();
                }
            }

            drivers.clear();
        }
    }

    // Test helpers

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
        WebDriverWait webDriverWait =
                new WebDriverWait(webDriver, Duration.ofSeconds(30));

        webDriverWait.ignoring(StaleElementReferenceException.class);

        return webDriverWait;
    }

    private String generateUsername() {
        return "test_" + UUID.randomUUID().toString()
                .replace("-", "").substring(0, 20);
    }

    private void checkAuthenticatedUser(WebDriver webDriver, String username) {
        WebDriverWait userWait = getWait(webDriver);

        userWait.until(ExpectedConditions.textToBePresentInElementLocated(
                By.cssSelector("#user-layout #username"), username));

        assertThat(webDriver.findElement(
                By.cssSelector("#user-layout #username")).getText())
                .contains(username);
    }

    private void register(WebDriver webDriver, String username) {
        WebDriverWait userWait = getWait(webDriver);

        webDriver.get(BASE_URL + "/register");

        userWait.until(ExpectedConditions.visibilityOfElementLocated(
                By.id("username-input"))).sendKeys(username);

        webDriver.findElement(By.id("email-input"))
                .sendKeys(username + "@example.com");

        List<WebElement> passwordInputs =
                webDriver.findElements(By.id("password-input"));

        for (WebElement passwordInput : passwordInputs) {
            passwordInput.sendKeys(PASSWORD);
        }

        userWait.until(ExpectedConditions.elementToBeClickable(
                By.id("register-button"))).click();

        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        checkAuthenticatedUser(webDriver, username);
    }

    private void loginAsAdmin(WebDriver webDriver) {
        WebDriverWait userWait = getWait(webDriver);

        webDriver.get(BASE_URL + "/login");

        userWait.until(ExpectedConditions.visibilityOfElementLocated(
                By.id("email-input"))).sendKeys(ADMIN_EMAIL);

        webDriver.findElement(By.id("password-input"))
                .sendKeys(ADMIN_PASSWORD);

        userWait.until(ExpectedConditions.elementToBeClickable(
                By.id("login-button"))).click();

        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/home"));

        checkAuthenticatedUser(webDriver, ADMIN_USERNAME);

        adminDriver = webDriver;
    }

    private WebDriver createRegisteredUser() {
        WebDriver userDriver = createDriver();

        register(userDriver, generateUsername());

        return userDriver;
    }

    // FAQ helpers

    private void openFaq(WebDriver webDriver) {
        WebDriverWait userWait = getWait(webDriver);

        webDriver.get(BASE_URL + "/faq");

        userWait.until(ExpectedConditions.urlToBe(BASE_URL + "/faq"));

        WebElement title = userWait.until(
                ExpectedConditions.visibilityOfElementLocated(
                        By.cssSelector(".faq-header h3")));

        assertThat(title.getText())
                .isEqualTo("Frequently Asked Questions");

        assertThat(webDriver.findElement(
                By.cssSelector("app-faq .description")).getText())
                .isEqualTo("Everything you need to know about Music Fever");

        // Wait until the FAQ request has completed
        userWait.until(d -> Boolean.TRUE.equals(
                ((JavascriptExecutor) d).executeScript(
                    "return performance.getEntriesByType('resource')"
                    + ".some(entry => entry.name.startsWith("
                    + "'https://127.0.0.1:8443/api/v1/faqs?')"
                    + " && entry.responseEnd > 0);"
                )
        ));
    }

    private void openAdminFaq() {
        openFaq(adminDriver);

        getWait(adminDriver).until(
                ExpectedConditions.elementToBeClickable(
                        By.className("add-faq-button")));
    }

    private void checkNonAdminControls(WebDriver webDriver) {
        assertThat(webDriver.findElements(
                By.className("add-faq-button"))).isEmpty();

        assertThat(webDriver.findElements(
                By.className("visibility-toggle"))).isEmpty();

        assertThat(webDriver.findElements(
                By.className("delete-faq-button"))).isEmpty();

        assertThat(webDriver.findElements(
                By.cssSelector("app-faq-card input.question"))).isEmpty();

        assertThat(webDriver.findElements(
                By.cssSelector("app-faq-card textarea.answer"))).isEmpty();

        assertThat(webDriver.findElements(
                By.cssSelector("app-faq-card button.purple-btn"))).isEmpty();
    }

    private void checkFaqCount(WebDriver webDriver, int expectedCount) {
        getWait(webDriver).until(
                ExpectedConditions.numberOfElementsToBe(
                        By.cssSelector(".scroll-content app-faq-card"),
                        expectedCount));

        assertThat(webDriver.findElements(
                By.cssSelector(".scroll-content app-faq-card")))
                .hasSize(expectedCount);
    }

    private WebElement findAdminFaqCard(
            WebDriver webDriver, String expectedQuestion) {

        List<WebElement> cards = webDriver.findElements(
                By.cssSelector(".scroll-content app-faq-card"));

        for (WebElement card : cards) {
            WebElement questionInput =
                    card.findElement(By.cssSelector("input.question"));

            String currentQuestion =
                    questionInput.getDomProperty("value");

            if (expectedQuestion.equals(currentQuestion)) {
                return card;
            }
        }

        return null;
    }

    private WebElement getAdminFaqCard(String expectedQuestion) {
        return getWait(adminDriver).until(
                d -> findAdminFaqCard(d, expectedQuestion));
    }

    private WebElement getUserFaqCard(
            WebDriver webDriver, String expectedQuestion) {

        return getWait(webDriver).until(
                ExpectedConditions.visibilityOfElementLocated(
                        By.xpath("//app-faq-card"
                                + "[.//p[@class='question' and "
                                + "normalize-space(.)='"
                                + expectedQuestion + "']]")));
    }

    private void fillFaqCard(
            WebElement card, String question, String answer) {

        WebElement questionInput =
                card.findElement(By.cssSelector("input.question"));

        WebElement answerInput =
                card.findElement(By.cssSelector("textarea.answer"));

        questionInput.clear();
        questionInput.sendKeys(question);

        answerInput.clear();
        answerInput.sendKeys(answer);
    }

    private void checkAdminFaq(
            String expectedQuestion,
            String expectedAnswer,
            boolean expectedVisibility) {

        // Wait until the saved FAQ matches the expected state
        getWait(adminDriver).until(d -> {
            WebElement card = findAdminFaqCard(d, expectedQuestion);

            if (card == null) {
                return false;
            }

            String answer = card.findElement(
                    By.cssSelector("textarea.answer"))
                    .getDomProperty("value");

            String visibility = card.findElement(
                    By.className("visibility-toggle"))
                    .getDomAttribute("aria-label");

            WebElement saveButton = card.findElement(
                    By.className("purple-btn"));

            return expectedAnswer.equals(answer)
                    && visibility.equals(
                        expectedVisibility ? "Hide FAQ" : "Show FAQ")
                    && !saveButton.isEnabled()
                    && !card.findElements(
                        By.className("delete-faq-button")).isEmpty();
        });

        WebElement card = getAdminFaqCard(expectedQuestion);

        assertThat(card.findElement(
                By.cssSelector("input.question"))
                .getDomProperty("value"))
                .isEqualTo(expectedQuestion);

        assertThat(card.findElement(
                By.cssSelector("textarea.answer"))
                .getDomProperty("value"))
                .isEqualTo(expectedAnswer);

        WebElement visibilityButton =
                card.findElement(By.className("visibility-toggle"));

        assertThat(visibilityButton.getDomAttribute("aria-label"))
                .isEqualTo(
                        expectedVisibility ? "Hide FAQ" : "Show FAQ");

        assertThat(visibilityButton.findElement(
                By.tagName("mat-icon")).getText())
                .isEqualTo(
                        expectedVisibility ? "visibility" : "visibility_off");

        WebElement saveButton =
                card.findElement(By.className("purple-btn"));

        assertThat(saveButton.getText()).isEqualTo("Save Changes");
        assertThat(saveButton.isEnabled()).isFalse();

        assertThat(card.findElement(
                By.className("delete-faq-button")).isDisplayed())
                .isTrue();
    }

    private void checkUserFaq(
            WebDriver webDriver,
            String expectedQuestion,
            String expectedAnswer) {

        WebElement card = getUserFaqCard(
                webDriver, expectedQuestion);

        assertThat(card.findElement(
                By.cssSelector("p.question")).getText())
                .isEqualTo(expectedQuestion);

        assertThat(card.findElement(
                By.cssSelector("p.answer")).getText())
                .isEqualTo(expectedAnswer);

        checkNonAdminControls(webDriver);
    }

    private void addFaq(
            String newQuestion,
            String newAnswer,
            boolean visible) {

        WebDriverWait adminWait = getWait(adminDriver);

        adminWait.until(ExpectedConditions.elementToBeClickable(
                By.className("add-faq-button"))).click();

        WebElement newFaq = getAdminFaqCard("");

        // Check the initial creation form
        assertThat(adminDriver.findElement(
                By.className("add-faq-button")).isEnabled())
                .isFalse();

        assertThat(newFaq.findElement(
                By.className("purple-btn")).getText())
                .isEqualTo("Save");

        assertThat(newFaq.findElement(
                By.className("purple-btn")).isEnabled())
                .isFalse();

        assertThat(newFaq.findElements(
                By.className("delete-faq-button"))).isEmpty();

        // Fill in the FAQ fields
        fillFaqCard(newFaq, newQuestion, newAnswer);

        if (!visible) {
            newFaq.findElement(
                    By.className("visibility-toggle")).click();
        }

        // Save the new FAQ
        adminWait.until(ExpectedConditions.elementToBeClickable(
                newFaq.findElement(By.className("purple-btn")))).click();

        // Wait until the creation form has been closed
        adminWait.until(ExpectedConditions.elementToBeClickable(
                By.className("add-faq-button")));

        checkAdminFaq(newQuestion, newAnswer, visible);
    }

    private void modifyFaq(
            String currentQuestion,
            String newQuestion,
            String newAnswer) {

        WebElement card = getAdminFaqCard(currentQuestion);

        assertThat(card.findElement(
                By.className("purple-btn")).isEnabled())
                .isFalse();

        // Modify the FAQ content
        fillFaqCard(card, newQuestion, newAnswer);

        getWait(adminDriver).until(
                ExpectedConditions.elementToBeClickable(
                        card.findElement(
                                By.className("purple-btn")))).click();
    }

    private void changeFaqVisibility(String expectedQuestion) {
        WebElement card = getAdminFaqCard(expectedQuestion);

        // Toggle FAQ visibility
        card.findElement(
                By.className("visibility-toggle")).click();

        // Save the visibility changes
        getWait(adminDriver).until(
                ExpectedConditions.elementToBeClickable(
                        card.findElement(
                                By.className("purple-btn")))).click();
    }

    private void deleteFaq(String expectedQuestion) {
        WebElement card = getAdminFaqCard(expectedQuestion);

        getWait(adminDriver).until(
                ExpectedConditions.elementToBeClickable(
                        card.findElement(
                                By.className("delete-faq-button")))).click();

        getWait(adminDriver).until(
                d -> findAdminFaqCard(d, expectedQuestion) == null);
    }

    private void cleanTestFaqs() {
        openAdminFaq();

        if (findAdminFaqCard(adminDriver, question) != null) {
            deleteFaq(question);
        }

        if (findAdminFaqCard(adminDriver, modifiedQuestion) != null) {
            deleteFaq(modifiedQuestion);
        }
    }

    // Tests

    /* FAQ access */

    @ParameterizedTest(name = "{0}")
    @Tag("system")
    @CsvSource({
        "Should access FAQ as a registered user, true",
        "Should access FAQ as an anonymous user, false"
    })
    void accessFaqAsNonAdmin(String testName, boolean registered) {
        // Given
        String username = generateUsername();

        if (registered) {
            register(driver, username);
        }

        // When
        openFaq(driver);

        // Then
        if (registered) {
            checkAuthenticatedUser(driver, username);
        } else {
            wait.until(ExpectedConditions.visibilityOfElementLocated(
                    By.id("auth-links")));
        }

        checkFaqCount(driver, 0);
        checkNonAdminControls(driver);
    }

    @Test
    @Tag("system")
    @DisplayName("Should access FAQ administration as an administrator")
    void accessFaqAsAdmin() {
        // Given
        loginAsAdmin(driver);

        // When
        openAdminFaq();

        // Then
        checkFaqCount(driver, 0);

        WebElement addButton = wait.until(
                ExpectedConditions.elementToBeClickable(
                        By.className("add-faq-button")));

        assertThat(addButton.isDisplayed()).isTrue();
        assertThat(addButton.isEnabled()).isTrue();

        // Open the FAQ creation form
        addButton.click();

        WebElement newFaq = getAdminFaqCard("");

        assertThat(newFaq.findElement(
                By.cssSelector("input.question"))
                .getDomProperty("value")).isEmpty();

        assertThat(newFaq.findElement(
                By.cssSelector("textarea.answer"))
                .getDomProperty("value")).isEmpty();

        assertThat(newFaq.findElement(
                By.className("visibility-toggle"))
                .getDomAttribute("aria-label"))
                .isEqualTo("Hide FAQ");

        assertThat(newFaq.findElement(
                By.className("purple-btn")).getText())
                .isEqualTo("Save");

        assertThat(newFaq.findElement(
                By.className("purple-btn")).isEnabled())
                .isFalse();

        assertThat(newFaq.findElements(
                By.className("delete-faq-button"))).isEmpty();

        assertThat(driver.findElement(
                By.className("add-faq-button")).isEnabled())
                .isFalse();
    }

    /* FAQ creation */

    @Test
    @Tag("system")
    @DisplayName("Should create FAQs and only display visible FAQs to non-admin users")
    void addFaqAndCheckUserDisplay() {
        // Given
        loginAsAdmin(driver);
        openAdminFaq();

        WebDriver registeredDriver = createRegisteredUser();
        WebDriver anonymousDriver = createDriver();

        openFaq(registeredDriver);
        openFaq(anonymousDriver);

        checkFaqCount(registeredDriver, 0);
        checkFaqCount(anonymousDriver, 0);

        // When
        addFaq(question, ANSWER, true);

        // Then
        checkFaqCount(adminDriver, 1);
        checkAdminFaq(question, ANSWER, true);

        // Verify that the visible FAQ is persisted
        openAdminFaq();

        checkAdminFaq(question, ANSWER, true);

        // Check the registered user display
        openFaq(registeredDriver);

        checkFaqCount(registeredDriver, 1);
        checkUserFaq(registeredDriver, question, ANSWER);

        // Check the anonymous user display
        openFaq(anonymousDriver);

        checkFaqCount(anonymousDriver, 1);
        checkUserFaq(anonymousDriver, question, ANSWER);

        // Create a hidden FAQ
        addFaq(modifiedQuestion, MODIFIED_ANSWER, false);

        openAdminFaq();

        checkFaqCount(adminDriver, 2);
        checkAdminFaq(question, ANSWER, true);
        checkAdminFaq(modifiedQuestion, MODIFIED_ANSWER, false);

        // Non-admin users must only receive the visible FAQ
        openFaq(registeredDriver);
        openFaq(anonymousDriver);

        checkFaqCount(registeredDriver, 1);
        checkFaqCount(anonymousDriver, 1);

        checkUserFaq(registeredDriver, question, ANSWER);
        checkUserFaq(anonymousDriver, question, ANSWER);
    }

    /* FAQ modification */

    @Test
    @Tag("system")
    @DisplayName("Should modify FAQ content and visibility for non-admin users")
    void modifyFaqAndCheckUserDisplay() {
        // Given
        loginAsAdmin(driver);
        openAdminFaq();

        addFaq(question, ANSWER, true);

        WebDriver registeredDriver = createRegisteredUser();
        WebDriver anonymousDriver = createDriver();

        openFaq(registeredDriver);
        openFaq(anonymousDriver);

        checkUserFaq(registeredDriver, question, ANSWER);
        checkUserFaq(anonymousDriver, question, ANSWER);

        // When
        modifyFaq(question, modifiedQuestion, MODIFIED_ANSWER);

        // Then
        checkAdminFaq(
                modifiedQuestion, MODIFIED_ANSWER, true);

        // Verify that the changes are persisted
        openAdminFaq();

        checkAdminFaq(
                modifiedQuestion, MODIFIED_ANSWER, true);

        openFaq(registeredDriver);
        openFaq(anonymousDriver);

        checkFaqCount(registeredDriver, 1);
        checkFaqCount(anonymousDriver, 1);

        checkUserFaq(
                registeredDriver, modifiedQuestion, MODIFIED_ANSWER);

        checkUserFaq(
                anonymousDriver, modifiedQuestion, MODIFIED_ANSWER);

        // Hide the FAQ
        changeFaqVisibility(modifiedQuestion);

        checkAdminFaq(
                modifiedQuestion, MODIFIED_ANSWER, false);

        // The administrator must still be able to access the FAQ
        openAdminFaq();

        checkFaqCount(adminDriver, 1);

        checkAdminFaq(
                modifiedQuestion, MODIFIED_ANSWER, false);

        // Non-admin users must not see the hidden FAQ
        openFaq(registeredDriver);
        openFaq(anonymousDriver);

        checkFaqCount(registeredDriver, 0);
        checkFaqCount(anonymousDriver, 0);

        checkNonAdminControls(registeredDriver);
        checkNonAdminControls(anonymousDriver);

        // Make the FAQ visible again
        changeFaqVisibility(modifiedQuestion);

        checkAdminFaq(
                modifiedQuestion, MODIFIED_ANSWER, true);

        openAdminFaq();

        checkAdminFaq(
                modifiedQuestion, MODIFIED_ANSWER, true);

        // The FAQ must be visible to non-admin users again
        openFaq(registeredDriver);
        openFaq(anonymousDriver);

        checkFaqCount(registeredDriver, 1);
        checkFaqCount(anonymousDriver, 1);

        checkUserFaq(
                registeredDriver, modifiedQuestion, MODIFIED_ANSWER);

        checkUserFaq(
                anonymousDriver, modifiedQuestion, MODIFIED_ANSWER);
    }

    /* FAQ deletion */

    @Test
    @Tag("system")
    @DisplayName("Should delete an FAQ and remove it from non-admin user displays")
    void deleteFaqAndCheckUserDisplay() {
        // Given
        loginAsAdmin(driver);
        openAdminFaq();

        addFaq(question, ANSWER, true);

        WebDriver registeredDriver = createRegisteredUser();
        WebDriver anonymousDriver = createDriver();

        openFaq(registeredDriver);
        openFaq(anonymousDriver);

        checkUserFaq(registeredDriver, question, ANSWER);
        checkUserFaq(anonymousDriver, question, ANSWER);

        // When
        deleteFaq(question);

        // Then
        checkFaqCount(adminDriver, 0);

        // Verify that the deletion is persisted
        openAdminFaq();

        checkFaqCount(adminDriver, 0);

        // Check that neither user can see the deleted FAQ
        openFaq(registeredDriver);
        openFaq(anonymousDriver);

        checkFaqCount(registeredDriver, 0);
        checkFaqCount(anonymousDriver, 0);

        checkNonAdminControls(registeredDriver);
        checkNonAdminControls(anonymousDriver);
    }
}
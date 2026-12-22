package com.musicfever.music_fever.config;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.musicfever.music_fever.enums.InboxMessageStatus;
import com.musicfever.music_fever.enums.InboxMessageCategory;
import com.musicfever.music_fever.model.Faq;
import com.musicfever.music_fever.model.InboxMessage;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.FaqRepository;
import com.musicfever.music_fever.repository.InboxRepository;
import com.musicfever.music_fever.repository.UserRepository;
import com.musicfever.music_fever.service.UserService;

import jakarta.annotation.PostConstruct;

@Component
@Profile({"dev", "docker"})
public class DatabaseInitializer {

    private final UserService userService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final FaqRepository faqRepository;
    private final InboxRepository inboxRepository;

    @Value("${musicfever.seed.demo:false}")
    private boolean seedDemo;

    @Value("${DEMO_USER_PASSWORD:}")
    private String demoUserPassword;

    @Value("${DEMO_ADMIN_PASSWORD:}")
    private String demoAdminPassword;

    @Value("${musicfever.seed.faqs:true}")
    private boolean seedFaqs;

    public DatabaseInitializer(
        UserService userService,
        UserRepository userRepository,
        PasswordEncoder encoder,
        FaqRepository faqRepository,
        InboxRepository inboxRepository
    ) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.passwordEncoder = encoder;
        this.faqRepository = faqRepository;
        this.inboxRepository = inboxRepository;
    }

    @PostConstruct
    public void initDatabase() {
        if (seedFaqs && faqRepository.count() == 0) {
            initFaqs();
        }

        if (seedDemo) {
            if (demoUserPassword.isBlank() || demoAdminPassword.isBlank()) {
                throw new IllegalStateException(
                    "Demo user passwords must be configured"
                );
            }

            initUsers();

            if (inboxRepository.count() == 0) {
                initInbox();
            }
        }
    }

    private void initUsers() {
        if (
            userRepository.findByUsername("armiiin").isEmpty() &&
            userRepository.findByEmail("armin@gmail.com").isEmpty()
        ) {
            UserEntity user1 = new UserEntity(
                "armiiin",
                passwordEncoder.encode(demoUserPassword),
                "armin@gmail.com"
            );

            user1.setAccountCreatedDate(LocalDate.of(2026, 7, 13));
            userService.saveNewUser(user1);
        }

        if (
            userRepository.findByUsername("fonssi").isEmpty() &&
            userRepository.findByEmail("fonssi@gmail.com").isEmpty()
        ) {
            UserEntity user2 = new UserEntity(
                "fonssi",
                passwordEncoder.encode(demoAdminPassword),
                "fonssi@gmail.com"
            );

            user2.setAccountCreatedDate(LocalDate.of(2026, 4, 29));
            user2.setRoles(new ArrayList<>(List.of("USER", "ADMIN")));
            userService.saveNewUser(user2);
        }
    }

    private void initFaqs() {

        faqRepository.saveAll(List.of(
            new Faq(
                "How do I create a room?",
                "To create a room, select Rooms from the sidebar (or tap the corresponding icon in the bottom navigation bar on mobile) and go to the Create Room tab. Please note that you must have a Music Fever account to create a room."
            ),
            new Faq(
                "Do I need Spotify Premium to create a room?",
                "Due to Spotify integration limitations, you don't need a linked Spotify Premium account to create a room. It's only required to play songs added to the queue. Without one, playback can be simulated."
            ),
            new Faq(
                "How do I join a room?",
                "There are two ways to join a room: scan the host's QR code or enter the room code in the corresponding field on the Rooms page."
            ),
            new Faq(
                "Can I be in more than one room at a time?",
                "No, you can only be in one room at a time. If you want to join a new room, you must leave your current one first."
            ),
            new Faq(
                "Why can't I find a song?",
                "If you can't find what you're looking for, use the link to search the external server directly. If you still can't find it, it has most likely been blocked by our administrators. Use Contact Us for more information."
            ),
            new Faq(
                "Can I use Music Fever without an account?",
                "You can use Music Fever without an account, but with restrictions. Guests can search for content (but cannot play music or simulate playback), join a room, and ask our administrators questions by providing an email address."
            ),
            new Faq(
                "What is the difference between a guest and registered user?",
                "Room participants can be registered users or guests. Registered users join with their Music Fever account and can revisit room details in their personal history. Guests join without an account, using a name of their choice, and can participate."
            )
        ));
    }

    private void initInbox() {

        InboxMessage message1 = new InboxMessage();
        message1.setEmail("john@example.com");
        message1.setUsername("john");
        message1.setCategory(InboxMessageCategory.PLAYBACK_ISSUES);
        message1.setMessage("Songs stop playing unexpectedly when I skip to the next track.");
        message1.setCreatedAt(LocalDate.now());
        message1.setRead(false);
        message1.setStatus(InboxMessageStatus.NEW);

        InboxMessage message2 = new InboxMessage();
        message2.setEmail("emma@example.com");
        message2.setUsername("emma");
        message2.setCategory(InboxMessageCategory.ROOM_ISSUES);
        message2.setMessage("I cannot join a room even though the invitation code is correct.");
        message2.setCreatedAt(LocalDate.now().minusDays(2));
        message2.setRead(true);
        message2.setStatus(InboxMessageStatus.IN_PROGRESS);

        InboxMessage message3 = new InboxMessage();
        message3.setEmail("alex@example.com");
        message3.setUsername("alex");
        message3.setCategory(InboxMessageCategory.CONNECTION);
        message3.setMessage("I was unable to connect my Spotify account.");
        message3.setCreatedAt(LocalDate.now().minusDays(5));
        message3.setRead(true);
        message3.setStatus(InboxMessageStatus.RESOLVED);

        inboxRepository.saveAll(List.of(message1, message2, message3));
    }
}
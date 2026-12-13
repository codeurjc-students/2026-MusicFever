package com.musicfever.music_fever.config;

import java.time.LocalDate;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.musicfever.music_fever.model.Faq;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.FaqRepository;
import com.musicfever.music_fever.service.UserService;

import jakarta.annotation.PostConstruct;

@Component
public class DatabaseInitializer {
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final FaqRepository faqRepository;

    public DatabaseInitializer(UserService userService, PasswordEncoder encoder, FaqRepository faqRepository) {
        this.userService = userService;
        this.passwordEncoder = encoder;
        this.faqRepository = faqRepository;
    }

    @PostConstruct 
    public void initDatabase(){
        // Users
        UserEntity user = new UserEntity("armiiin", passwordEncoder.encode("eras1325"), "armin@gmail.com");
        user.setAccountCreatedDate(LocalDate.of(2026, 7, 13));
        this.userService.saveNewUser(user);

        // Faqs
        this.faqRepository.save(new Faq(
            "How do I create a room?", 
            "To create a room, select Rooms from the sidebar (or tap the corresponding icon in the bottom navigation bar on mobile) and go to the Create Room tab. Please note that you must have a Music Fever account to create a room."
        ));

        this.faqRepository.save(new Faq(
            "Do I need Spotify Premium to create a room?", 
            "Due to Spotify integration limitations, you don't need a linked Spotify Premium account to create a room. It's only required to play songs added to the queue. Without one, playback can be simulated."
        ));

        this.faqRepository.save(new Faq(
            "How do I join a room?", 
            "There are two ways to join a room: scan the host's QR code or enter the room code in the corresponding field on the Rooms page."
        ));

        this.faqRepository.save(new Faq(
            "Can I be in more than one room at a time?", 
            "No, you can only be in one room at a time. If you want to join a new room, you must leave your current one first."
        ));

        this.faqRepository.save(new Faq(
            "Why can't I find a song?", 
            "If you can't find what you're looking for, use the link to search the external server directly. If you still can't find it, it has most likely been blocked by our administrators. Use Contact Us for more information."
        ));

        this.faqRepository.save(new Faq(
            "Can I use Music Fever without an account?", 
            "You can use Music Fever without an account, but with restrictions. Guests can search for content (but cannot play music or simulate playback), join a room, and ask our administrators questions by providing an email address."
        ));

        this.faqRepository.save(new Faq(
            "What is the difference between a guest and registered user?", 
            "Room participants can be registered users or guests. Registered users join with their Music Fever account and can revisit room details in their personal history. Guests join without an account, using a name of their choice, and can participate."
        ));
    }
}

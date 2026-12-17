package com.musicfever.music_fever.config;

import java.util.ArrayList;
import java.util.List;

import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.service.UserService;

import jakarta.annotation.PostConstruct;

@Component
@Profile("system")
public class TestDatabaseInitializer {
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;

    public TestDatabaseInitializer(UserService userService, PasswordEncoder encoder) {
        this.userService = userService;
        this.passwordEncoder = encoder;
    }

    @PostConstruct 
    public void initDatabase(){
        // Users
        UserEntity admin = new UserEntity("faq-test-admin", passwordEncoder.encode("FaqTest123!"), "faq-test-admin@example.com");
        admin.setRoles(new ArrayList<>(List.of("USER", "ADMIN")));
        this.userService.saveNewUser(admin);
    }
}
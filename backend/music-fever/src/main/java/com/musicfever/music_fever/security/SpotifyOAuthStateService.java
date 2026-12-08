package com.musicfever.music_fever.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class SpotifyOAuthStateService {

    private static final Duration STATE_DURATION = Duration.ofMinutes(10);

    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<Long, PendingAuthorization> states = new ConcurrentHashMap<>();
    private record PendingAuthorization(String state, Instant expiresAt) {}

    public String generateState(long userId) {
        Instant now = Instant.now();

        states.entrySet().removeIf(entry ->
            !now.isBefore(entry.getValue().expiresAt())
        );

        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);

        String state = Base64.getUrlEncoder()
            .withoutPadding()
            .encodeToString(bytes);

        states.put(
            userId,
            new PendingAuthorization(
                state,
                now.plus(STATE_DURATION)
            )
        );

        return state;
    }

    public boolean validateState(long userId, String state) {
        if (state == null || state.isBlank()) {
            return false;
        }

        PendingAuthorization pending = states.get(userId);

        if (pending == null) {
            return false;
        }

        if (!Instant.now().isBefore(pending.expiresAt())) {
            states.remove(userId, pending);
            return false;
        }

        boolean matches = MessageDigest.isEqual(
            pending.state().getBytes(StandardCharsets.UTF_8),
            state.getBytes(StandardCharsets.UTF_8)
        );

        return matches && states.remove(userId, pending);
    }

    public void invalidateState(long userId) {
        states.remove(userId);
    }

    @Scheduled(fixedDelay = 60000)
    public void cleanExpiredStates() {
        Instant now = Instant.now();

        states.forEach((userId, pending) -> {
            if (!now.isBefore(pending.expiresAt())) {
                states.remove(userId, pending);
            }
        });
    }
}
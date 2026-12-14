package com.musicfever.music_fever.config;

import java.util.List;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;

import com.musicfever.music_fever.model.UserEntity;

import jakarta.persistence.EntityManager;

@Configuration
@Profile("system")
public class SystemConfig {

    @Bean
    ApplicationRunner createFaqTestAdmin(
            EntityManager entityManager,
            TransactionTemplate transactionTemplate,
            PasswordEncoder passwordEncoder) {

        return args -> transactionTemplate.executeWithoutResult(status -> {

            Long existing = entityManager.createQuery(
                "SELECT COUNT(u) FROM UserEntity u WHERE u.username = :username",
                Long.class
            )
            .setParameter("username", "faq-test-admin")
            .getSingleResult();

            if (existing > 0) {
                return;
            }

            UserEntity admin = new UserEntity(
                "faq-test-admin",
                passwordEncoder.encode("FaqTest123!"),
                "faq-test-admin@example.com"
            );

            admin.setRoles(List.of("USER", "ADMIN"));

            entityManager.persist(admin);
        });
    }
}
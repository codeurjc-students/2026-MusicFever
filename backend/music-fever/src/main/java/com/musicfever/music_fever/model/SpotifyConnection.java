package com.musicfever.music_fever.model;

import java.time.Instant;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;

@Entity
@Getter
public class SpotifyConnection {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private long id;

    @JsonIgnore
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private UserEntity user;

    private String spotifyAccountId;

    @JsonIgnore
    @Column(columnDefinition = "text")
    private String encryptedRefreshToken; //token encrypted

    private Instant connectedAt;

    public SpotifyConnection() {}

    public SpotifyConnection(UserEntity user, String spotifyAccountId, String encryptedRefreshToken) {
        this.user = user;
        updateAuthorization(spotifyAccountId, encryptedRefreshToken);
    }

    public void updateAuthorization(String spotifyAccountId, String encryptedRefreshToken) {
        this.spotifyAccountId = spotifyAccountId;
        this.encryptedRefreshToken = encryptedRefreshToken;
        this.connectedAt = Instant.now();
    }

    public void updateRefreshToken(String encryptedRefreshToken) {
        this.encryptedRefreshToken = encryptedRefreshToken;
    }
    
    public boolean requiresReconnection() {
        return this.encryptedRefreshToken == null;
    }

    public void invalidateAuthorization() {
        this.encryptedRefreshToken = null;
    }
}
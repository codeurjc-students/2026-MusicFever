package com.musicfever.music_fever.model;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

import com.musicfever.music_fever.enums.MusicProvider;
import com.musicfever.music_fever.enums.UserStatus;
import com.musicfever.music_fever.model.queue.TrackQueue;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity 
@Getter 
@Setter 
public class UserEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private long id;

    @Column(nullable = false, unique = true)
    private String username;
    
    private String password;

    @Enumerated(EnumType.STRING)
    private UserStatus status;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(columnDefinition = "text")
    private String profilePicture;

    @ElementCollection(fetch = FetchType.EAGER)
	private List<String> roles;

    private LocalDate accountCreatedDate;

    @Enumerated(EnumType.STRING)
    private MusicProvider musicProvider = MusicProvider.NONE;

    @OneToOne
    private TrackQueue userQueue;

    @ManyToOne(fetch = FetchType.LAZY)
    private Room activeRoom;

    public UserEntity() {
        /* Constructor used by the JPA interface. */
        this.roles = List.of("USER");
        this.status = UserStatus.ACTIVE;
    }

    /* Constructor without the profile picture of the user. */
    public UserEntity(String username, String password, String email) {
        if ((!username.isBlank()) && (!password.isBlank()) && (!email.isBlank())) {
            this.username = username;
            this.password = password;
            this.email = email;
            this.roles = List.of("USER");
            this.status = UserStatus.ACTIVE;
            this.accountCreatedDate = LocalDate.now();
        }
    }

    @Override
    public boolean equals(Object o) {
        if (!(o instanceof UserEntity that)) return false;
        return id == that.id && Objects.equals(username, that.username) && Objects.equals(email, that.email);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, username, email);
    }

    public void setUserQueue(TrackQueue queue){
        this.userQueue = queue;
    }

    public void setUserQueue(List<Track> tracks){
        this.userQueue.empty();
        for(Track track: tracks){
            this.userQueue.enqueue(track);
        }
    }
}

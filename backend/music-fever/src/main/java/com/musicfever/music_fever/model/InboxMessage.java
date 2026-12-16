package com.musicfever.music_fever.model;

import java.time.LocalDate;

import com.musicfever.music_fever.enums.InboxMessageStatus;
import com.musicfever.music_fever.enums.InboxMessageCategory;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class InboxMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    private String email;
    private String username;

    @Enumerated(EnumType.STRING)
    private InboxMessageCategory category;

    private String message;
    private LocalDate createdAt;
    private boolean read;

    @Enumerated(EnumType.STRING)
    private InboxMessageStatus status;

    public InboxMessage(){}

}
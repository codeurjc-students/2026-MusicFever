package com.musicfever.music_fever.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.musicfever.music_fever.enums.InboxMessageCategory;
import com.musicfever.music_fever.service.InboxService;

import org.springframework.web.bind.annotation.RequestBody;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@RestController 
@Tag(name = "Inbox Messages", description = "Endpoints for managing inbox messages")
@RequestMapping("/api/v1/inbox")
public class InboxController {
    private final InboxService service;

    public InboxController(InboxService inboxService){
        this.service = inboxService;
    }

    @PostMapping
    public ResponseEntity<Void> sendMessage(@RequestBody InboxMessageRequest request) {
        this.service.addMessage(request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    public record InboxMessageRequest(
        @NotBlank String username,
        @NotBlank @Email String email,
        @NotNull InboxMessageCategory category,
        @NotBlank String message
    ) {}
}

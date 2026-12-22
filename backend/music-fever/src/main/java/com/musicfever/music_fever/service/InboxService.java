package com.musicfever.music_fever.service;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.musicfever.music_fever.controller.InboxController.InboxMessageRequest;
import com.musicfever.music_fever.dto.inbox.InboxMessageDTO;
import com.musicfever.music_fever.enums.InboxMessageStatus;
import com.musicfever.music_fever.exception.InboxMessageNotFoundException;
import com.musicfever.music_fever.mapper.model.InboxMapper;
import com.musicfever.music_fever.model.InboxMessage;
import com.musicfever.music_fever.repository.InboxRepository;

@Service
public class InboxService {
    private InboxRepository repository;
    private InboxMapper mapper;

    public InboxService(InboxRepository repository, InboxMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    public int getNumberOfUnreadMessages() {
        return this.repository.countByReadFalse();
    }

    public Page<InboxMessageDTO> getInboxPage(String filter, Pageable pageable) {
        Page<InboxMessage> page;

        if (filter == null){
            page = this.repository.findAllByOrderByCreatedAtDesc(pageable);
        } else if (filter.equals("UNREAD")){
            page = this.repository.findByReadFalseOrderByCreatedAtDesc(pageable);
        } else if (filter.equals("RESOLVED")){
            page = this.repository.findByStatusOrderByCreatedAtDesc(InboxMessageStatus.RESOLVED, pageable);
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid inbox filter");
        }

        return page.map(mapper::toDTO);
    }

    public void setInboxMessageToRead(Long inboxId) {
        Optional<InboxMessage> op = this.repository.findById(inboxId);

        if (op.isEmpty()){
            throw new InboxMessageNotFoundException();
        }
        InboxMessage message = op.get();
        message.setRead(true);
        this.repository.save(message);
    }

    public void setInboxMessageToResolved(Long inboxId) {
        Optional<InboxMessage> op = this.repository.findById(inboxId);

        if (op.isEmpty()){
            throw new InboxMessageNotFoundException();
        }
        InboxMessage message = op.get();
        message.setStatus(InboxMessageStatus.RESOLVED);
        this.repository.save(message);
    }

    public void addMessage(InboxMessageRequest request) {
        InboxMessage message = new InboxMessage(
            request.username(),
            request.email(),
            request.category(),
            request.message()
        );

        this.repository.save(message);
    }
    
}

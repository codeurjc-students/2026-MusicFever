package com.musicfever.music_fever.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.musicfever.music_fever.enums.InboxMessageStatus;
import com.musicfever.music_fever.model.InboxMessage;

public interface InboxRepository extends JpaRepository<InboxMessage, Long>{
    public int countByReadFalse();

    public Page<InboxMessage> findByReadFalse(Pageable pageable);

    public Page<InboxMessage> findByStatus(InboxMessageStatus resolved, Pageable pageable);
}

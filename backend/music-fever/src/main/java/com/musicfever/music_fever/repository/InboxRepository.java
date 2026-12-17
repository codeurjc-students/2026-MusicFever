package com.musicfever.music_fever.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.musicfever.music_fever.enums.InboxMessageStatus;
import com.musicfever.music_fever.model.InboxMessage;

public interface InboxRepository extends JpaRepository<InboxMessage, Long>{
    public int countByReadFalse();

    public Page<InboxMessage> findByReadFalseOrderByCreatedAtDesc(Pageable pageable);

    public Page<InboxMessage> findByStatusOrderByCreatedAtDesc(InboxMessageStatus resolved, Pageable pageable);

    public Page<InboxMessage> findAllByOrderByCreatedAtDesc(Pageable pageable);
}

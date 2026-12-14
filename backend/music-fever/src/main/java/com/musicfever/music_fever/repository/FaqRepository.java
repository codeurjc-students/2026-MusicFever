package com.musicfever.music_fever.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.musicfever.music_fever.model.Faq;

public interface FaqRepository extends JpaRepository<Faq, Long>{
    public Page<Faq> findAllByOrderByIdAsc(Pageable pageable);

    public Page<Faq> findAllByVisibleTrueOrderByIdAsc(Pageable pageable);
}

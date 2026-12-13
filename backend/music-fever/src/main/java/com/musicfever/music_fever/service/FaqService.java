package com.musicfever.music_fever.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.musicfever.music_fever.dto.faq.FaqDTO;
import com.musicfever.music_fever.mapper.model.FaqMapper;
import com.musicfever.music_fever.model.Faq;
import com.musicfever.music_fever.repository.FaqRepository;

@Service
public class FaqService {
    private final FaqRepository repository;
    private final FaqMapper mapper;

    public FaqService(FaqRepository faqRepository, FaqMapper faqMapper){
        this.repository = faqRepository;
        this.mapper = faqMapper;
    }

    public Page<FaqDTO> getFaqPage(Pageable pageable) {
        Page<Faq> page = this.repository.findAllByOrderByIdAsc(pageable);
        return page.map(mapper::toDTO);
    }
}

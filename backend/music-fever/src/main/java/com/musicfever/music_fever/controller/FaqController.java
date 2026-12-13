package com.musicfever.music_fever.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.musicfever.music_fever.dto.faq.FaqDTO;
import com.musicfever.music_fever.service.FaqService;
import org.springframework.web.bind.annotation.GetMapping;

@RestController 
@Tag(name = "Frecuently asked questions", description = "Endpoints for managing frecuently asked questions")
@RequestMapping("api/v1/faqs")
public class FaqController {
    private final FaqService service;

    public FaqController(FaqService faqService){
        this.service = faqService;
    }

    @GetMapping("")
    public Page<FaqDTO> getFaqPage(Pageable pageable) {
        return this.service.getFaqPage(pageable);
    }
    
}

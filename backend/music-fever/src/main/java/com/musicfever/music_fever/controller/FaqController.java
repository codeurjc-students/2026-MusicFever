package com.musicfever.music_fever.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;

import com.musicfever.music_fever.dto.faq.FaqDTO;
import com.musicfever.music_fever.service.FaqService;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;


@RestController 
@Tag(name = "Frecuently asked questions", description = "Endpoints for managing frecuently asked questions")
@RequestMapping("api/v1/faqs")
public class FaqController {
    private final FaqService service;

    public FaqController(FaqService faqService){
        this.service = faqService;
    }

    @GetMapping("")
    public Page<FaqDTO> getFaqPage(Authentication auth, Pageable pageable) {
        String username;
        if (auth == null){
            username = "";
        } else {
            username = auth.getName();
        }

        return this.service.getFaqPage(username, pageable);
    }

    @PostMapping("/add")
    public ResponseEntity<FaqDTO> addFaq(Authentication auth, @RequestBody FaqDTO dto) {
        return ResponseEntity.ok(this.service.addFaq(auth.getName(), dto));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<FaqDTO> modifyFaq(Authentication auth, @RequestBody FaqDTO dto, @PathVariable Long id) {
        return ResponseEntity.ok(this.service.modifyFaq(auth.getName(), dto, id));
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> deleteFaq(Authentication auth, @PathVariable Long id) {
        this.service.deleteFaq(auth.getName(), id);
        return ResponseEntity.ok().build();
    }
}

package com.musicfever.music_fever.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.musicfever.music_fever.dto.faq.FaqDTO;
import com.musicfever.music_fever.mapper.model.FaqMapper;
import com.musicfever.music_fever.model.Faq;
import com.musicfever.music_fever.repository.FaqRepository;

@Service
public class FaqService {
    private final FaqRepository repository;
    private final FaqMapper mapper;
    private final UserService userService;

    public FaqService(FaqRepository faqRepository, FaqMapper faqMapper, UserService userService){
        this.repository = faqRepository;
        this.mapper = faqMapper;
        this.userService = userService;
    }

    private void checkIfActiveUserIsAdmin(String name){
        if (!this.userService.checkIfActiveUserIsAdmin(name)) {
            throw new AccessDeniedException("User is not allowed to perform this action");
        }
    }

    public Page<FaqDTO> getFaqPage(String name, Pageable pageable) {
        Page<Faq> page;
        if (name == null || name.isEmpty()){
            page = this.repository.findAllByVisibleTrueOrderByIdAsc(pageable);
        } else {
            try {
                checkIfActiveUserIsAdmin(name);
                page = this.repository.findAllByOrderByIdAsc(pageable);
            } catch (AccessDeniedException e){
                page = this.repository.findAllByVisibleTrueOrderByIdAsc(pageable);
            }
        }
        return page.map(mapper::toDTO);
    }

    public FaqDTO addFaq(String name, FaqDTO dto) {
        checkIfActiveUserIsAdmin(name);
        Faq faq = new Faq(dto.question(), dto.answer(), dto.visible());
        this.repository.save(faq);
        return this.mapper.toDTO(faq);
    }

    public FaqDTO modifyFaq(String name, FaqDTO dto, long id) {
        checkIfActiveUserIsAdmin(name);
        Faq faq = this.mapper.toDomain(dto);
        faq.setId(id);
        this.repository.save(faq);
        return this.mapper.toDTO(faq);
    }

    public void deleteFaq(String name, Long id) {
        checkIfActiveUserIsAdmin(name);
        this.repository.deleteById(id);
    }
}

package com.musicfever.music_fever.mapper.model;

import org.mapstruct.Mapper;

import com.musicfever.music_fever.dto.faq.FaqDTO;
import com.musicfever.music_fever.model.Faq;

@Mapper(componentModel = "spring")
public interface FaqMapper {
    public FaqDTO toDTO(Faq faq);

    public Faq toDomain(FaqDTO dto);
}

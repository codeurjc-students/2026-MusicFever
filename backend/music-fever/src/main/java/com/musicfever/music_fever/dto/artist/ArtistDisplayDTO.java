package com.musicfever.music_fever.dto.artist;

import java.util.Set;

public record ArtistDisplayDTO(Long id, String name, Long listeners, String bigImage, Set<String> genres){}
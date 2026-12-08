package com.musicfever.music_fever.dto.api.spotify;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter 
@Setter 
@JsonIgnoreProperties(ignoreUnknown = true)
public class SpotifyArtistDTO {
    private String id;
    private String href;
    private String name;
    private String smallImage;
    private String bigImage;

    @JsonProperty("images")
    private void stablishImage(List<ImageDTO> images) {
        if (images != null && !images.isEmpty()) {
            this.smallImage = images.getLast().url();
            this.bigImage = images.getFirst().url();
        }
    }
}

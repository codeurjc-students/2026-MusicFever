package com.musicfever.music_fever.dto.api.spotify;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SpotifyUserDTO {
    @JsonProperty("account_id")
    private String accountId;
}
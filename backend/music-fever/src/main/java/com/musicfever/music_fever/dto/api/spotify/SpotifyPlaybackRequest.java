package com.musicfever.music_fever.dto.api.spotify;

public record SpotifyPlaybackRequest(
    String spotifyId,
    String deviceId
) {}
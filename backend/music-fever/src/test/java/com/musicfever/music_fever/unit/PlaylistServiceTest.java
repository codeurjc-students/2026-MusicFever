package com.musicfever.music_fever.unit;


import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mapstruct.factory.Mappers;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import com.musicfever.music_fever.dto.playlist.PlaylistDTO;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.exception.PlaylistNotFoundException;
import com.musicfever.music_fever.mapper.model.PlaylistMapper;
import com.musicfever.music_fever.mapper.model.PlaylistMapperImpl;
import com.musicfever.music_fever.mapper.model.TrackMapper;
import com.musicfever.music_fever.model.Image;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.PlaylistRepository;
import com.musicfever.music_fever.service.PlaylistService;
import com.musicfever.music_fever.service.TrackService;

@ActiveProfiles("unit")
public class PlaylistServiceTest {

    // Mocks and tools
    PlaylistService service;
    TrackService trackService;
    PlaylistMapper mapper;
    PlaylistRepository repository;

    // Test Objects
    private static final int TEST_OBJECTS = 3;
    Playlist[] playlistTestArray;
    UserEntity userTest;
    Track trackTest;
    TrackDTO trackDTOTest;
    PlaylistDTO playlistDTOTest;
    Pageable pageable = PageRequest.of(0, 10);

    @BeforeEach
    void setup(){
        // Given
        trackService = mock(TrackService.class);
        repository = mock(PlaylistRepository.class);
        TrackMapper trackMapper = Mappers.getMapper(TrackMapper.class);
        mapper = new PlaylistMapperImpl(trackMapper);

        service = new PlaylistService(repository, mapper, trackService);

        userTest = mock(UserEntity.class);
        when(userTest.getUsername()).thenReturn("TestUser");

        trackTest = new Track();
        trackTest.setId(1L);
        trackTest.setName("Test Track");

        trackDTOTest = trackMapper.toDTO(trackTest);

        playlistTestArray = new Playlist[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++){
            Playlist playlist = new Playlist();
            playlist.setId((long) i);
            playlist.setName("Test Playlist " + i);
            playlist.setDescription("Test Description " + i);
            playlist.setCreationDate(LocalDate.now().minusDays(i));
            playlist.setUser(userTest);
            playlist.setTracks(new ArrayList<>());

            Image image = new Image();
            image.setUrl("Test Image " + i);
            playlist.setImage(image);

            playlistTestArray[i] = playlist;
        }

        Image image = new Image();
        image.setUrl("Test Image");

        playlistDTOTest = new PlaylistDTO(
            1L,
            "Test Playlist",
            "Test Description",
            LocalDate.now(),
            1,
            image,
            List.of(trackDTOTest)
        );
    }

    @Test
    @DisplayName("Get user playlists ordered by creation date")
    void getUserPlaylistsTest(){
        // When
        when(repository.findByUser_UsernameOrderByCreationDateDesc(
                userTest.getUsername(), pageable))
            .thenReturn(new PageImpl<Playlist>(
                List.of(playlistTestArray)
            ));

        Page<PlaylistDTO> results =
            this.service.getUserPlaylists(userTest, pageable);

        // Then
        assertEquals(TEST_OBJECTS, results.getTotalElements());

        for (int i = 0; i < TEST_OBJECTS; i++){
            assertEquals(
                playlistTestArray[i].getName(),
                results.getContent().get(i).name()
            );
        }

        verify(repository, times(1))
            .findByUser_UsernameOrderByCreationDateDesc(
                userTest.getUsername(), pageable
            );
    }

    @Test
    @DisplayName("Get global playlists created by administrators")
    void getGlobalPlaylistsTest(){
        // When
        when(repository.findByUser_RolesContainingOrderByCreationDateDesc(
                "ADMIN", pageable))
            .thenReturn(new PageImpl<Playlist>(
                List.of(playlistTestArray)
            ));

        Page<PlaylistDTO> results =
            this.service.getGlobalPlaylists(pageable);

        // Then
        assertEquals(TEST_OBJECTS, results.getTotalElements());

        for (int i = 0; i < TEST_OBJECTS; i++){
            assertEquals(
                playlistTestArray[i].getName(),
                results.getContent().get(i).name()
            );
        }

        verify(repository, times(1))
            .findByUser_RolesContainingOrderByCreationDateDesc(
                "ADMIN", pageable
            );
    }

    @Test
    @DisplayName("Create a playlist with the given data and tracks")
    void addPlaylist_givenAPlaylistDTO(){
        // When
        when(trackService.getTracksByDTOs(playlistDTOTest.tracks()))
            .thenReturn(List.of(trackTest));

        this.service.addPlaylist(userTest, playlistDTOTest);

        // Then
        verify(repository, times(1)).save(argThat(playlist ->
            playlist.getName().equals(playlistDTOTest.name())
            && playlist.getDescription().equals(playlistDTOTest.description())
            && playlist.getCreationDate().equals(LocalDate.now())
            && playlist.getImage().getUrl().equals(playlistDTOTest.image().getUrl())
            && playlist.getTracks().equals(List.of(trackTest))
            && playlist.getSize() == 1
            && playlist.getUser() == userTest
        ));

        verify(trackService, times(1))
            .getTracksByDTOs(playlistDTOTest.tracks());
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    @DisplayName("Modify a playlist and update its image if necessary")
    void modifyPlaylist_givenAPlaylistDTO(boolean changeImage){
        // Given
        Playlist playlist = playlistTestArray[1];

        if (!changeImage){
            playlist.getImage().setUrl(playlistDTOTest.image().getUrl());
        }

        String previousImage = playlist.getImage().getUrl();

        // When
        when(repository.findByIdAndUser_Username(
                playlist.getId(), userTest.getUsername()))
            .thenReturn(Optional.of(playlist));

        when(trackService.getTracksByDTOs(playlistDTOTest.tracks()))
            .thenReturn(List.of(trackTest));

        this.service.modifyPlaylist(
            userTest, playlist.getId(), playlistDTOTest
        );

        // Then
        assertEquals(playlistDTOTest.name(), playlist.getName());
        assertEquals(playlistDTOTest.description(), playlist.getDescription());
        assertEquals(playlistDTOTest.image().getUrl(), playlist.getImage().getUrl());
        assertEquals(List.of(trackTest), playlist.getTracks());
        assertEquals(1, playlist.getSize());

        if (changeImage){
            assertNotEquals(previousImage, playlist.getImage().getUrl());
        } else {
            assertEquals(previousImage, playlist.getImage().getUrl());
        }

        verify(repository, times(1)).save(playlist);
    }

    @Test
    @DisplayName("Delete an existing playlist belonging to the active user")
    void deletePlaylist_givenAnExistingPlaylist(){
        // When
        when(repository.findByIdAndUser_Username(
                playlistTestArray[0].getId(), userTest.getUsername()))
            .thenReturn(Optional.of(playlistTestArray[0]));

        this.service.deletePlaylist(
            userTest, playlistTestArray[0].getId()
        );

        // Then
        verify(repository, times(1)).delete(playlistTestArray[0]);
    }

    @Test
    @DisplayName("Get a playlist belonging to the active user")
    void getPlaylist_givenAnExistingPlaylist(){
        // When
        when(repository.findByIdAndUser_Username(
                playlistTestArray[0].getId(), userTest.getUsername()))
            .thenReturn(Optional.of(playlistTestArray[0]));

        PlaylistDTO result =
            this.service.getPlaylist(userTest, playlistTestArray[0].getId());

        // Then
        assertEquals(playlistTestArray[0].getId(), result.id());
        assertEquals(playlistTestArray[0].getName(), result.name());
        assertEquals(playlistTestArray[0].getDescription(), result.description());
        assertEquals(playlistTestArray[0].getImage().getUrl(), result.image().getUrl());
    }

    @Test
    @DisplayName("Play a playlist and add its tracks to the user's queue")
    void playPlaylist_givenANonEmptyPlaylist(){
        // Given
        Playlist playlist = playlistTestArray[0];
        playlist.setTracks(new ArrayList<>(List.of(trackTest)));

        TrackDisplayDTO trackDisplay = mock(TrackDisplayDTO.class);

        // When
        when(repository.findByIdAndUser_Username(
                playlist.getId(), userTest.getUsername()))
            .thenReturn(Optional.of(playlist));

        when(trackService.getTrackDTOById(trackTest.getId()))
            .thenReturn(trackDisplay);

        TrackDisplayDTO result =
            this.service.playPlaylist(userTest, playlist.getId());

        // Then
        assertEquals(trackDisplay, result);
        verify(userTest, times(1)).setUserQueue(playlist.getTracks());
        verify(trackService, times(1))
            .getTrackDTOById(trackTest.getId());
    }

    @Test
    @DisplayName("Return null when playing an empty playlist")
    void playPlaylist_givenAnEmptyPlaylist(){
        // When
        when(repository.findByIdAndUser_Username(
                playlistTestArray[0].getId(), userTest.getUsername()))
            .thenReturn(Optional.of(playlistTestArray[0]));

        TrackDisplayDTO result =
            this.service.playPlaylist(userTest, playlistTestArray[0].getId());

        // Then
        assertNull(result);
        verifyNoInteractions(trackService);
        verify(userTest, never()).setUserQueue(anyList());
    }

    @Test
    @DisplayName("Add an existing track to a playlist")
    void addSongToPlaylist_givenAnExistingTrack(){
        // Given
        Playlist playlist = playlistTestArray[0];
        int previousSize = playlist.getSize();

        // When
        when(repository.findByIdAndUser_Username(
                playlist.getId(), userTest.getUsername()))
            .thenReturn(Optional.of(playlist));

        when(trackService.getTrackById(trackTest.getId()))
            .thenReturn(trackTest);

        this.service.addSongToPlaylist(
            userTest, playlist.getId(), trackTest.getId()
        );

        // Then
        assertEquals(previousSize + 1, playlist.getSize());
        assertEquals(trackTest, playlist.getTracks().getLast());

        verify(trackService, times(1))
            .getTrackById(trackTest.getId());
        verify(repository, times(1)).save(playlist);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "modify",
        "delete",
        "get",
        "play",
        "addTrack"
    })
    @DisplayName("Throw an exception when the playlist does not belong to the user or does not exist")
    void playlistNotFoundTest(String operation){
        // Given
        Long id = 4L;

        // When
        when(repository.findByIdAndUser_Username(id, userTest.getUsername()))
            .thenReturn(Optional.empty());

        // Then
        assertThrows(PlaylistNotFoundException.class, () -> {
            switch (operation){
                case "modify" ->
                    this.service.modifyPlaylist(userTest, id, playlistDTOTest);
                case "delete" ->
                    this.service.deletePlaylist(userTest, id);
                case "get" ->
                    this.service.getPlaylist(userTest, id);
                case "play" ->
                    this.service.playPlaylist(userTest, id);
                case "addTrack" ->
                    this.service.addSongToPlaylist(userTest, id, trackTest.getId());
            }
        });

        verify(repository, times(1))
            .findByIdAndUser_Username(id, userTest.getUsername());
    }
}
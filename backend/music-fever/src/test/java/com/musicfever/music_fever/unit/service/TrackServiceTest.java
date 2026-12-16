package com.musicfever.music_fever.unit.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mapstruct.factory.Mappers;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Page;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.data.domain.Pageable;

import com.musicfever.music_fever.dto.api.spotify.SpotifyTrackDTO;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.enums.TrackStatus;
import com.musicfever.music_fever.exception.TrackNotFoundException;
import com.musicfever.music_fever.mapper.model.TrackMapper;
import com.musicfever.music_fever.model.Album;
import com.musicfever.music_fever.model.Artist;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.repository.TrackRepository;
import com.musicfever.music_fever.service.MusicService;
import com.musicfever.music_fever.service.TrackService;

@ActiveProfiles("unit")
public class TrackServiceTest {
    // Mocks and tools
    TrackService service;
    MusicService musicService;
    TrackMapper mapper;
    TrackRepository repository;

    // Test Objects
    private static final int TEST_OBJECTS = 3;
    Track[] trackTestArray;
    Artist artistTest;
    Album albumTest;
    Pageable pageable = PageRequest.of(0, 10);

    @BeforeEach 
    void setup(){
        // Given
        musicService = mock(MusicService.class);
        repository = mock(TrackRepository.class);
        mapper = Mappers.getMapper(TrackMapper.class);

        service = new TrackService(repository, mapper, musicService);

        trackTestArray = new Track[TEST_OBJECTS];
        for(int i = 0; i < TEST_OBJECTS; i++){
            trackTestArray[i] = new Track();
            trackTestArray[i].setId((long) i);
            trackTestArray[i].setSpotifyId("Spotify " + i);
            trackTestArray[i].setName("Test Track " + i);
        }

        artistTest = new Artist();
        artistTest.setId(2L);

        albumTest = new Album();
        albumTest.setId(1L);
    }

    public static Stream<Arguments> setRepository(){
        Track trackStatic = new Track();
        trackStatic.setId(1L);
        trackStatic.setName("Test Track");
        return Stream.of(
            Arguments.of("Test Track", trackStatic),
            Arguments.of("", null)
        );
    }

    @ParameterizedTest 
    @MethodSource("setRepository")
    @DisplayName("Find tracks containing a search string in its name")
    void givenSearchString_getTracksContainingSearch(String search, Track track){
        // When
        when(repository.findByNameContainingIgnoreCaseAndStatus(search, TrackStatus.AVAILABLE))
            .thenReturn(track == null ? List.of() : List.of(track));
        List<Track> result = this.service.searchName(search);

        // Then
        verify(repository, times(1)).findByNameContainingIgnoreCaseAndStatus(anyString(), TrackStatus.AVAILABLE);
        if (track == null){
            assertTrue(result.isEmpty());
        } else {
            assertEquals(1, result.size());
        }
    }

    @Test 
    @DisplayName("Given a external search response, get tracks involved")
    void searchTrack_givenAExternalSearchResult(){
        // Given
        List<SpotifyTrackDTO> dtos = new ArrayList<>();
        for (int i = 0; i < TEST_OBJECTS; i++){
            SpotifyTrackDTO dto = new SpotifyTrackDTO();
            dto.setId(this.trackTestArray[i].getSpotifyId());
            dtos.add(dto);
        }

        // When
        when(repository.findBySpotifyId(anyString())).thenReturn(Optional.empty());
        when(repository.findBySpotifyId(this.trackTestArray[1].getSpotifyId()))
            .thenReturn(Optional.of(this.trackTestArray[1]));

        when(musicService.loadTrack(dtos.get(0))).thenReturn(this.trackTestArray[0]);
        when(musicService.loadTrack(dtos.get(2))).thenReturn(this.trackTestArray[2]);

        List<Track> result = this.service.searchTracks(dtos);

        // Then
        verify(repository, times(3)).findBySpotifyId(anyString());
        assertEquals(TEST_OBJECTS, result.size());

        for (int i = 0; i < TEST_OBJECTS; i++){
            assertEquals(this.trackTestArray[i].getName(), result.get(i).getName());
        }
    }

    @Test
    @DisplayName("Get track DTOs by IDs, ignoring tracks that do not exist")
    void getTrackDTOsByIdsTest(){
        // When
        for (int i = 0; i < TEST_OBJECTS; i++){
            when(repository.findById(trackTestArray[i].getId()))
                .thenReturn(Optional.of(trackTestArray[i]));
        }

        when(repository.findById(4L)).thenReturn(Optional.empty());

        List<TrackDTO> results = this.service.getTrackDTOsByIds(List.of(0L, 4L, 1L, 2L));

        // Then
        assertEquals(TEST_OBJECTS, results.size());

        for (int i = 0; i < TEST_OBJECTS; i++){
            assertEquals(trackTestArray[i].getName(), results.get(i).name());
        }

        verify(repository, times(4)).findById(anyLong());
    }

    @Test
    @DisplayName("Get track and track DTO by ID or throw an exception if not found")
    void getTrackByIdTest(){
        // When
        when(repository.findById(anyLong())).thenReturn(Optional.empty());
        when(repository.findById(trackTestArray[0].getId()))
            .thenReturn(Optional.of(trackTestArray[0]));

        // Then
        assertEquals(trackTestArray[0], this.service.getTrackById(0L));
        assertEquals(trackTestArray[0].getName(), this.service.getTrackDTOById(0L).name());

        assertThrows(TrackNotFoundException.class, () -> {
            this.service.getTrackById(4L);
        });

        assertThrows(TrackNotFoundException.class, () -> {
            this.service.getTrackDTOById(4L);
        });
    }

    @ParameterizedTest
    @ValueSource(longs = {0L, 1L, 2L, 4L})
    @DisplayName("Check whether a track exists in the repository")
    void existsTrackByIdTest(Long id){
        // When
        if (id < TEST_OBJECTS){
            when(repository.findById(id))
                .thenReturn(Optional.of(trackTestArray[id.intValue()]));
        } else {
            when(repository.findById(id)).thenReturn(Optional.empty());
        }

        boolean result = this.service.existsTrackById(id);

        // Then
        assertEquals(id < TEST_OBJECTS, result);
        verify(repository, times(1)).findById(id);
    }

    @Test
    @DisplayName("Get tracks from DTOs, handling null and missing tracks")
    void getTracksByDTOsTest(){
        // Given
        List<TrackDTO> dtos = new ArrayList<>();

        for (int i = 0; i < TEST_OBJECTS; i++){
            dtos.add(mapper.toDTO(trackTestArray[i]));
        }

        // When
        for (int i = 0; i < TEST_OBJECTS; i++){
            when(repository.findById(trackTestArray[i].getId()))
                .thenReturn(Optional.of(trackTestArray[i]));
        }

        when(repository.findById(4L)).thenReturn(Optional.empty());

        List<Track> results = this.service.getTracksByDTOs(dtos);
        List<Track> nullResults = this.service.getTracksByDTOs(null);

        // Then
        assertEquals(TEST_OBJECTS, results.size());
        assertTrue(nullResults.isEmpty());

        for (int i = 0; i < TEST_OBJECTS; i++){
            assertEquals(trackTestArray[i], results.get(i));
        }

        assertThrows(TrackNotFoundException.class, () -> {
            this.service.getTracksByDTOs(
                List.of(new TrackDTO(4L, "Unknown Track", null, null, null, null, null))
            );
        });
    }

    @Test 
    @DisplayName("Get artist's popular tracks from the repository")
    void getArtistPopularTracks(){
        // When
        when(this.repository.findTopTracksByArtistAndStatus(artistTest.getId(), TrackStatus.AVAILABLE, pageable))
            .thenReturn(new PageImpl<Track>(List.of(trackTestArray)));

        Page<TrackDTO> results = this.service.getArtistPopularTracks(artistTest, pageable);

        // Then
        assertEquals(TEST_OBJECTS, results.getTotalElements());
        
        for (int i = 0; i < TEST_OBJECTS; i++){
            assertEquals(trackTestArray[i].getName(), results.getContent().get(i).name());
        }
    }

    @Test 
    @DisplayName("Get album's tracklist from the repository")
    void getAlbumTracklist(){
        // When
        when(this.repository.findByAlbumIdAndStatusOrderByDiscNumberAscNumberAsc(albumTest.getId(), TrackStatus.AVAILABLE,pageable))
            .thenReturn(new PageImpl<Track>(List.of(trackTestArray)));

        Page<TrackDTO> results = this.service.getAlbumTracklist(albumTest, pageable);

        // Then
        assertEquals(TEST_OBJECTS, results.getTotalElements());
        
        for (int i = 0; i < TEST_OBJECTS; i++){
            assertEquals(trackTestArray[i].getName(), results.getContent().get(i).name());
        }
    }
}

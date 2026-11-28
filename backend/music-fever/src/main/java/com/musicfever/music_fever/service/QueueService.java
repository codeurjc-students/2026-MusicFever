package com.musicfever.music_fever.service;

import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.model.queue.TrackQueue;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class QueueService {
    private TrackService trackService;

    public QueueService(TrackService trackService){
        this.trackService = trackService;
    }

    @Transactional
    public List<TrackDTO> getActiveUserQueue(UserEntity activeUser) {
        List<Long> trackIDs = activeUser.getUserQueue().getQueue();
        return this.trackService.getTrackDTOsByIds(trackIDs);
    }

    @Transactional
    public TrackDisplayDTO getNextSongForUser(UserEntity activeUser) {
        Long nextSongId = activeUser.getUserQueue().next();
        if (nextSongId == null){
            return null;
        }
        return this.trackService.getTrackDTOById(nextSongId);
    }

    @Transactional
    public boolean hasPrevious(UserEntity activeUser) {
        return activeUser.getUserQueue().hasPrevious();
    }

    @Transactional
    public TrackDisplayDTO getPreviousSongForUser(UserEntity activeUser) {
        Long previousSongId = activeUser.getUserQueue().previous();
        if (previousSongId == null){
            return null;
        }
        return this.trackService.getTrackDTOById(previousSongId);
    }

    @Transactional
    public boolean addTrackToUserQueue(UserEntity activeUser, Long id) {
        if (this.trackService.existsTrackById(id)){
            activeUser.getUserQueue().enqueue(id);
            return true;
        }
        return false;
    }

    @Transactional
    public boolean addNextTrackToQueue(UserEntity activeUser, Long id) {
        if (this.trackService.existsTrackById(id)){
            activeUser.getUserQueue().addFirst(id);
            return true;
        }
        return false;
    }

    @Transactional
    public TrackDisplayDTO getTrackPlaying(UserEntity activeUser) {
        Long trackId = activeUser.getUserQueue().front();

        if (trackId == null) {
            return null;
        }

        return this.trackService.getTrackDTOById(trackId);
    }

    @Transactional 
    public void emptyUserQueue(UserEntity activeUser) {
    TrackQueue queue = activeUser.getUserQueue();
    Long currentTrackId = queue.front();

    queue.empty();

    if (currentTrackId != null) {
        queue.enqueue(currentTrackId);
    }
}

    @Transactional
    public TrackDisplayDTO playTrack(UserEntity activeUser, Long id) {
        if (!trackService.existsTrackById(id)) {
            return null;
        }

        TrackQueue queue = activeUser.getUserQueue();
        queue.empty();
        queue.enqueue(id);

        return trackService.getTrackDTOById(id);
    }
}

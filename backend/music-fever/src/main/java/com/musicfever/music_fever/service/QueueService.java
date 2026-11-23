package com.musicfever.music_fever.service;

import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.model.UserEntity;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class QueueService {
    private TrackService trackService;

    public QueueService(TrackService trackService){
        this.trackService = trackService;
    }

    public List<TrackDTO> getActiveUserQueue(UserEntity activeUser) {
        List<Long> trackIDs = activeUser.getUserQueue().getQueue();
        return this.trackService.getTrackDTOsByIds(trackIDs);
    }

    public TrackDTO getNextSongForUser(UserEntity activeUser) {
        Long nextSongId = activeUser.getUserQueue().dequeue();
        return this.trackService.getTrackDTOById(nextSongId);
    }

    public boolean addTrackToUserQueue(UserEntity activeUser, Long id) {
        if (this.trackService.existsTrackById(id)){
            activeUser.getUserQueue().enqueue(id);
            return true;
        }
        return false;
    }

    public boolean addNextTrackToQueue(UserEntity activeUser, Long id) {
        if (this.trackService.existsTrackById(id)){
            activeUser.getUserQueue().addFirst(id);
            return true;
        }
        return false;
    }
}

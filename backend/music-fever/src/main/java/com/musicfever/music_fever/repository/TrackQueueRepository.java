package com.musicfever.music_fever.repository;

import com.musicfever.music_fever.model.queue.TrackQueue;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TrackQueueRepository extends JpaRepository<TrackQueue, Long> {}
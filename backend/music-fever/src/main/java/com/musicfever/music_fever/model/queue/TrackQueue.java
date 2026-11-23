package com.musicfever.music_fever.model.queue;

import com.musicfever.music_fever.model.Track;
import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;

@Entity
public class TrackQueue {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    private List<Long> queue;
    private int currentIndex;

    public TrackQueue(){
        this.queue = new ArrayList<>();
        this.currentIndex = 0;
    }

    public void enqueue(Long id) {
        boolean finished = currentIndex == queue.size();
        queue.addLast(id);

        if (finished) {
            currentIndex = queue.size() - 1;
        }
    }

    public void enqueue(Track track) {
        if (track != null) {
            enqueue(track.getId());
        }
    }

    public void addFirst(Long id) {
        boolean finished = currentIndex == queue.size();
        queue.add(Math.min(currentIndex + 1, queue.size()), id);

        if (finished) {
            currentIndex = queue.size() - 1;
        }
    }

    public Long front() {
        if (queue.isEmpty() || currentIndex >= queue.size()) {
            return null;
        }
        return queue.get(currentIndex);
    }

    public Long next() {
        if (currentIndex < queue.size()) {
            currentIndex++;
        }
        return front();
    }

    public Long previous() {
        if (currentIndex > 0) {
            currentIndex--;
        }
        return front();
    }

    public boolean hasNext() {
        return currentIndex < queue.size();
    }

    public boolean hasPrevious() {
        return currentIndex > 0;
    }

    public void empty() {
        queue.clear();
        currentIndex = 0;
    }

    public boolean isEmpty(){
        return this.queue.isEmpty();
    }

    public List<Long> getQueue(){
        int start = Math.min(currentIndex + 1, queue.size());
        return new ArrayList<>(queue.subList(start, queue.size()));
    }
}
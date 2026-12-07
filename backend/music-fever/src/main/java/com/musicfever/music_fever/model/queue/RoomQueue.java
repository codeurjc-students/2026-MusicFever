package com.musicfever.music_fever.model.queue;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.musicfever.music_fever.enums.RoomTrackState;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.RoomTrack;
import com.musicfever.music_fever.model.RoomUser;
import com.musicfever.music_fever.model.Track;

import jakarta.persistence.CascadeType;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PostLoad;
import jakarta.persistence.Transient;

@Entity 
public class RoomQueue {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @OneToMany(cascade = CascadeType.ALL)
    @OrderColumn
    private List<RoomTrack> playbackHistory;

    @ManyToMany
    @OrderColumn
    private List<Track> defaultTracklist;

    @Transient
    private FairPriorityQueue<RoomTrack, String> fairQueue;

    @ElementCollection
    private Map<String, Integer> fairQueueOwnerCount = new HashMap<>();

    @ManyToMany(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @OrderColumn
    private List<RoomTrack> fairQueueTracks = new ArrayList<>();

    @ElementCollection
    @OrderColumn
    private List<Integer> fairQueuePriorities = new ArrayList<>();

    @OneToMany(cascade = CascadeType.ALL)
    @OrderColumn
    private List<RoomTrack> hostTracklist;

    private int playlistPointer;
    private int playbackPointer;

    @ManyToOne(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    private RoomTrack currentTrack;
    
    public RoomQueue(){}
    
    public RoomQueue(Playlist defaultPlaylist) {
        this.playbackHistory = new ArrayList<>();
        this.defaultTracklist = new ArrayList<>(defaultPlaylist.getTracks());
        this.playlistPointer = 0;
        this.fairQueue = new FairPriorityQueue<>();
        this.hostTracklist = new ArrayList<>();
        this.currentTrack = null;
        this.playbackPointer = -1;
    }

    public void addAsParticipant(RoomTrack track, RoomUser user){
        track.setAddedAt(LocalDateTime.now());
        this.fairQueue.add(track, user.getUsername());
        this.syncFairQueue();
    }

    public void addAsHost(RoomTrack track){
        track.setAddedAt(LocalDateTime.now());
        this.hostTracklist.addLast(track);
    }

    public RoomTrack getCurrentTrack(){
        return this.currentTrack;
    }

    public RoomTrack next() {
        if (this.playbackPointer + 2 < this.playbackHistory.size()) {
            this.currentTrack.setState(RoomTrackState.PLAYED);
            this.currentTrack = this.playbackHistory.get(this.playbackPointer + 2);
            this.playbackPointer++;
        } else {
            if (this.currentTrack != null) {
                if (this.playbackPointer + 1 == this.playbackHistory.size()) {
                    this.currentTrack.setState(RoomTrackState.PLAYED);
                    this.playbackHistory.addLast(this.currentTrack);
                }
                this.playbackPointer++;
                this.currentTrack = null;
            }

            if (!this.hostTracklist.isEmpty()) {
                this.currentTrack = this.hostTracklist.removeFirst();
            } else if (!this.fairQueue.isEmpty()) {
                this.currentTrack = this.fairQueue.dequeue();
                this.syncFairQueue();
            } else if (!this.defaultTracklist.isEmpty()) {
                this.currentTrack = new RoomTrack(this.defaultTracklist.get(this.playlistPointer));
                this.playlistPointer++;

                if (this.playlistPointer == this.defaultTracklist.size()) {
                    this.playlistPointer = 0;
                }
            }
        }

        if (this.currentTrack != null){
            this.currentTrack.setPlayedAt(LocalDateTime.now());
        }
        return this.currentTrack;
    }

    public RoomTrack peek() {
        if (this.playbackPointer + 2 < this.playbackHistory.size()) {
            return this.playbackHistory.get(this.playbackPointer + 2);
        }

        if (!this.hostTracklist.isEmpty()) {
            return this.hostTracklist.getFirst();
        } else if (!this.fairQueue.isEmpty()) {
            return this.fairQueue.peek();
        } else if (!this.defaultTracklist.isEmpty()) {
            return new RoomTrack(this.defaultTracklist.get(this.playlistPointer));
        }

        return null;
    }

    public RoomTrack previous() {
        if (this.playbackPointer >= 0) {
            if (this.currentTrack != null &&
                this.playbackPointer + 1 == this.playbackHistory.size()) {
                this.playbackHistory.addLast(this.currentTrack);
            }

            this.currentTrack = this.playbackHistory.get(this.playbackPointer);
            this.playbackPointer--;

            return this.currentTrack;
        }

        return null;
    }

    public RoomTrack peekPrevious() {
        if (this.playbackPointer >= 0) {
            return this.playbackHistory.get(this.playbackPointer);
        }
        return null;
    }

    public boolean hasNext(){
        return this.peek() != null;
    }

    public boolean hasPrevious(){
        return this.peekPrevious() != null;
    }

    public List<RoomTrack> getPlaybackHistory(){
        return this.playbackHistory;
    }

    public List<RoomTrack> getQueue(){
        List<RoomTrack> tracks = new ArrayList<>();
        tracks.addAll(this.hostTracklist);
        tracks.addAll(this.fairQueue.getQueue());
        return tracks;
    }

    @PostLoad
    private void restoreFairQueue() {
        this.fairQueue = new FairPriorityQueue<>(
            this.fairQueueOwnerCount,
            this.fairQueueTracks,
            this.fairQueuePriorities
        );
    }

    private void syncFairQueue() {
        this.fairQueueOwnerCount.clear();
        this.fairQueueOwnerCount.putAll(this.fairQueue.getOwnerCount());

        this.fairQueueTracks.clear();
        this.fairQueueTracks.addAll(this.fairQueue.getTracks());

        this.fairQueuePriorities.clear();
        this.fairQueuePriorities.addAll(this.fairQueue.getPriorities());
    }
}

package com.musicfever.music_fever.model.queue;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.musicfever.music_fever.exception.EmptyQueueException;

/*
    A fair priority queue is based on a priority queue
    Two generic values: value in the queue (K) and T (indicator)
    The K elements are ordered according to the number of times the T indicator has added elements to the queue
*/
public class FairPriorityQueue<K, T> {
    private Map<T, Integer> ownerCount;
    private List<List<K>> queue;
    private int size;

    public FairPriorityQueue(){
        this.ownerCount = new HashMap<>();
        this.queue = new ArrayList<>();
        this.size = 0;
    }

    public FairPriorityQueue(Map<T, Integer> ownerCount, List<K> tracks, List<Integer> priorities) {
        this.ownerCount = new HashMap<>(ownerCount);
        this.queue = new ArrayList<>();
        this.size = tracks.size();

        for (int i = 0; i < tracks.size(); i++) {
            int priority = priorities.get(i);

            while (this.queue.size() <= priority) {
                this.queue.add(new ArrayList<>());
            }

            this.queue.get(priority).addLast(tracks.get(i));
        }
    }

    public int size(){
        return this.size;
    }

    public boolean isEmpty(){
        return this.size == 0;
    }

    public void add(K item, T indicator){
        int priority;
        if(this.ownerCount.containsKey(indicator)){
            priority = this.ownerCount.get(indicator);
            this.ownerCount.put(indicator, priority + 1);
        } else {
            this.ownerCount.put(indicator, 1);
            priority = 0;
        }

        while (this.queue.size() <= priority) {
            this.queue.add(new ArrayList<>());
        }

        this.queue.get(priority).addLast(item);
        this.size++;
    }

    public K dequeue(){
        if (!this.isEmpty()){
            int i = 0;
            while (i < this.queue.size() && this.queue.get(i).isEmpty()){
                i++;
            }
            if (i < this.queue.size()){
                this.size--;
                return this.queue.get(i).removeFirst();
            } else {
                throw new EmptyQueueException("Empty queue but says it has items");
            }
        }
        return null;
    }

    public K peek(){
        if (!this.isEmpty()){
            int i = 0;
            while (i < this.queue.size() && this.queue.get(i).isEmpty()){
                i++;
            }
            if (i < this.queue.size()){
                return this.queue.get(i).getFirst();
            } else {
                throw new EmptyQueueException("Empty queue but says it has items");
            }
        }
        return null;
    }

    public List<K> getQueue(){
        List<K> tracks = new ArrayList<>();
        for (List<K> level : this.queue) {
            tracks.addAll(level);
        }

        return tracks;
    }

    /* Persist Methods */
    public Map<T, Integer> getOwnerCount() {
        return new HashMap<>(this.ownerCount);
    }

    public List<K> getTracks() {
        List<K> tracks = new ArrayList<>();

        for (List<K> level : this.queue) {
            tracks.addAll(level);
        }

        return tracks;
    }

    public List<Integer> getPriorities() {
        List<Integer> priorities = new ArrayList<>();

        for (int i = 0; i < this.queue.size(); i++) {
            for (int j = 0; j < this.queue.get(i).size(); j++) {
                priorities.add(i);
            }
        }

        return priorities;
    }
}
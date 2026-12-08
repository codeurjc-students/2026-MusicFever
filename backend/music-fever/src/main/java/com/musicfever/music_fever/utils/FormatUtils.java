package com.musicfever.music_fever.utils;


import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

public final class FormatUtils {

    private FormatUtils() {}

    public static String formatDate(LocalDate date) {
        if(date == null){
            return null;
        }

        return date.format(
            DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH)
        );
    }

    public static String formatDuration(Integer milliseconds) {
        int totalSeconds = milliseconds / 1000;
        int minutes = totalSeconds / 60;
        int seconds = totalSeconds % 60;

        return String.format("%d:%02d", minutes, seconds);
    }
}
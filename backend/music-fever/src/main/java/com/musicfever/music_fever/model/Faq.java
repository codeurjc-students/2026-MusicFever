package com.musicfever.music_fever.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Faq {
    @Id 
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    private String question;
    private String answer;
    private boolean visible;

    public Faq(){}

    public Faq(String question, String answer){
        this.question = question;
        this.answer = answer;
        this.visible = true;
    }

    public Faq(String question, String answer, boolean visible){
        this.question = question;
        this.answer = answer;
        this.visible = visible;
    }
}

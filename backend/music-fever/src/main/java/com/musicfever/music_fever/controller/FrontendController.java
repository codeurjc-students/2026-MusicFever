package com.musicfever.music_fever.controller;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
@Profile("docker")
public class FrontendController {

    @GetMapping({
        "/home",
        "/info",
        "/search",
        "/profile",
        "/admin-portal",
        "/artist/{id}",
        "/album/{id}",
        "/player",
        "/create-playlist",
        "/modify/{id}",
        "/rooms",
        "/rooms/{code}",
        "/stats",
        "/faq",
        "/privacy",
        "/terms",
        "/login",
        "/register",
        "/error"
    })
    public String forward() {
        return "forward:/index.html";
    }
}
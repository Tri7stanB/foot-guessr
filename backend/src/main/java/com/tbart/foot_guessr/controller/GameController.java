package com.tbart.foot_guessr.controller;

import com.tbart.foot_guessr.dto.DailyChallengeDto;
import com.tbart.foot_guessr.services.GameService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@RequestMapping("/api/daily")
@RestController
public class GameController {
    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping
    public DailyChallengeDto getDailyChallenge() {
        return gameService.getDailyChallenge(Instant.now())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Aucun défi disponible."));
    }
}

package com.tbart.foot_guessr.controller;

import com.tbart.foot_guessr.dto.PlayerStatsDto;
import com.tbart.foot_guessr.dto.ScoreDto;
import com.tbart.foot_guessr.services.ScoreService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RequestMapping("/api/players/{wikidataId}/scores")
@RestController
public class ScoreController {
    private final ScoreService scoreService;

    public ScoreController(ScoreService scoreService) {
        this.scoreService = scoreService;
    }

    @PostMapping
    public PlayerStatsDto submitScore(@PathVariable String wikidataId, @RequestBody ScoreDto score) {
        try {
            return scoreService.submit(wikidataId, score.points())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Footballeur inconnu."));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }
}

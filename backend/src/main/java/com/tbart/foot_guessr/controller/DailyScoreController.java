package com.tbart.foot_guessr.controller;

import com.tbart.foot_guessr.dto.DailyScoreDto;
import com.tbart.foot_guessr.dto.LeaderboardDto;
import com.tbart.foot_guessr.services.DailyScoreService;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;

@RequestMapping("/api/daily/{date}/scores")
@RestController
public class DailyScoreController {
    private final DailyScoreService dailyScoreService;

    public DailyScoreController(DailyScoreService dailyScoreService) {
        this.dailyScoreService = dailyScoreService;
    }

    @GetMapping
    public LeaderboardDto getLeaderboard(@PathVariable LocalDate date,
                                         @RequestParam(defaultValue = "") String browserId) {
        return dailyScoreService.getLeaderboard(date, browserId);
    }

    @PostMapping
    public LeaderboardDto submitScore(@PathVariable LocalDate date, @RequestBody DailyScoreDto score) {
        try {
            return dailyScoreService.submit(date, score, Instant.now());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pseudo déjà pris.");
        }
    }
}

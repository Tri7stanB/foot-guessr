package com.tbart.foot_guessr.repositories;

import com.tbart.foot_guessr.entities.Player;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PlayerRepository extends JpaRepository<Player, Long> {
    Player findPlayerById(Long id);

    boolean existsByWikidataId(String wikidataId);

    // Mode "connus" : seuls les joueurs retenus lors de la sélection manuelle
    long countByFamousTrue();

    Page<Player> findAllByFamousTrue(Pageable pageable);

    // Défi du jour : sans club, un joueur connu serait impossible à deviner
    List<Player> findAllByFamousTrueAndCareerIsNotEmptyOrderByWikidataId();
}

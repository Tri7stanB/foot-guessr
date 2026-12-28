package com.tbart.foot_guessr.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Table(name="contract")
@Entity
@Getter
@Setter
public class Contract {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "contract_id")
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "player_id", nullable = false)
    private Player player;

    @ManyToOne(optional = false)
    @JoinColumn(name = "club", nullable = false)
    private Club club;

    @Column(name = "start_year")
    private int startYear;

    @Column(name = "end_year")
    private Integer endYear;

    // true si le joueur était prêté à ce club, sans lui appartenir
    @Column(name = "loan", nullable = false)
    private boolean loan;

    public void setId(Long id) {
        this.id = id;
    }

    public Long getId() {
        return id;
    }
}

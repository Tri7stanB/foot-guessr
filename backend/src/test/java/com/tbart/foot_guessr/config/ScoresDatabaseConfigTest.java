package com.tbart.foot_guessr.config;

import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ScoresDatabaseConfigTest {

    @Test
    void configurePostgres_readsTheAddressGivenByHosts() {
        HikariDataSource dataSource = new HikariDataSource();
        ScoresDatabaseConfig.configurePostgres(dataSource,
                "postgresql://tristan:a%3Ab%40c@ep-test.neon.tech/scores?sslmode=require");

        assertThat(dataSource.getJdbcUrl())
                .isEqualTo("jdbc:postgresql://ep-test.neon.tech/scores?sslmode=require");
        assertThat(dataSource.getUsername()).isEqualTo("tristan");
        assertThat(dataSource.getPassword()).isEqualTo("a:b@c");
    }
}

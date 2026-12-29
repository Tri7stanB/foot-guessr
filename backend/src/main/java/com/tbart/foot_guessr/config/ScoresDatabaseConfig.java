package com.tbart.foot_guessr.config;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.net.URI;

/**
 * Les scores ont leur propre base, permanente. Les joueurs restent en mémoire et sont réimportés
 * des CSV à chaque démarrage : une correction des CSV s'applique donc toujours.
 */
@Configuration
public class ScoresDatabaseConfig {

    // DB_CLOSE_DELAY : sans lui, H2 efface la base dès que le pool ferme sa dernière connexion
    private static final String IN_MEMORY = "jdbc:h2:mem:scores;DB_CLOSE_DELAY=-1";

    // defaultCandidate = false : la base principale reste configurée par Spring Boot
    @Bean(defaultCandidate = false)
    public HikariDataSource scoresDataSource(@Value("${scores.database-url}") String databaseUrl) {
        HikariDataSource dataSource = new HikariDataSource();
        dataSource.setPoolName("scores");
        if (databaseUrl.isBlank()) {
            dataSource.setJdbcUrl(IN_MEMORY);
        } else {
            configurePostgres(dataSource, databaseUrl.trim());
        }

        dataSource.setMaximumPoolSize(3);
        // Aucune connexion gardée au repos, pour laisser une base gratuite se mettre en veille
        dataSource.setMinimumIdle(0);
        dataSource.setIdleTimeout(60_000);
        dataSource.setKeepaliveTime(0);
        // Une base injoignable ne doit ni empêcher le jeu de démarrer, ni bloquer longtemps
        dataSource.setInitializationFailTimeout(-1);
        dataSource.setConnectionTimeout(10_000);
        return dataSource;
    }

    /** Les hébergeurs donnent postgresql://utilisateur:motdepasse@hote/base, que JDBC ne lit pas. */
    static void configurePostgres(HikariDataSource dataSource, String databaseUrl) {
        URI uri = URI.create(databaseUrl);
        String[] credentials = uri.getUserInfo().split(":", 2);
        String port = uri.getPort() == -1 ? "" : ":" + uri.getPort();

        dataSource.setJdbcUrl("jdbc:postgresql://" + uri.getHost() + port + uri.getPath()
                + (uri.getQuery() == null ? "" : "?" + uri.getQuery()));
        dataSource.setUsername(credentials[0]);
        dataSource.setPassword(credentials[1]);
    }
}

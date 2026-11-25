package dev.diyar68.tasktracker.config;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@Configuration(proxyBeanMethods = false)
public class SQLiteConfig {

    @Bean
    HikariDataSource dataSource(@Value("${tasktracker.database.path}") String databasePath)
            throws IOException {
        Path databaseFile = Path.of(databasePath).toAbsolutePath().normalize();
        Files.createDirectories(databaseFile.getParent());

        HikariDataSource dataSource = new HikariDataSource();
        dataSource.setDriverClassName("org.sqlite.JDBC");
        dataSource.setJdbcUrl("jdbc:sqlite:" + databaseFile);
        // Serialize database access within this application instance.
        dataSource.setMaximumPoolSize(1);
        return dataSource;
    }
}

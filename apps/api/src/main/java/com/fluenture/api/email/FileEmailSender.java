package com.fluenture.api.email;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Development only (`./gradlew bootRun` turns it on): each email becomes a text file, so reset
 * links can be opened locally. Emails hold secrets, so they never go to the log.
 */
@Component
@ConditionalOnProperty(name = "fluenture.email.provider", havingValue = "file")
class FileEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(FileEmailSender.class);

    private final Path directory;
    private final Clock clock;

    FileEmailSender(@Value("${fluenture.email.directory:build/dev-emails}") Path directory, Clock clock) {
        this.directory = directory;
        this.clock = clock;
        log.warn("Emails are written to {} instead of being sent. Development only.", directory.toAbsolutePath());
    }

    @Override
    public void send(String to, String subject, String body) {
        try {
            Files.createDirectories(directory);
            Path file = directory.resolve(clock.millis() + ".txt");
            Files.writeString(file, "To: " + to + "\nSubject: " + subject + "\n\n" + body, StandardCharsets.UTF_8);
            log.info("Wrote an email to {}", file.toAbsolutePath());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}

package com.fluenture.api.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Development only: writes emails to the log instead of sending them. Reset links are secrets,
 * so production must configure a real provider (fluenture.email.provider).
 */
@Component
@ConditionalOnProperty(name = "fluenture.email.provider", havingValue = "log", matchIfMissing = true)
class LoggingEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingEmailSender.class);

    LoggingEmailSender() {
        log.warn("Emails are written to this log, not sent. Do not use this in production.");
    }

    @Override
    public void send(String to, String subject, String body) {
        log.info("Email to {}: {}\n{}", to, subject, body);
    }
}

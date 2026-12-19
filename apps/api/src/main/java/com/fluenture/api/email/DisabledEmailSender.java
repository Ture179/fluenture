package com.fluenture.api.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Used until a provider is configured: nothing is sent, and the log says so (without content). */
@Component
@ConditionalOnProperty(name = "fluenture.email.provider", havingValue = "none", matchIfMissing = true)
class DisabledEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(DisabledEmailSender.class);

    DisabledEmailSender() {
        log.warn("No email provider configured (fluenture.email.provider): emails are not sent.");
    }

    @Override
    public void send(String to, String subject, String body) {
        log.warn("Email not sent: no provider configured.");
    }
}

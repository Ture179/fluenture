package com.fluenture.api.email;

/** Sends transactional emails. The real provider is chosen with hosting (story #79). */
public interface EmailSender {

    void send(String to, String subject, String body);
}

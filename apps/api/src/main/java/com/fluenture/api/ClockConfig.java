package com.fluenture.api;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
class ClockConfig {

    /** One clock for the whole API, so tests can control time. */
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}

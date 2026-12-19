package com.fluenture.api.web;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

/**
 * Error body of every API failure: a stable code the app translates, and per-field codes for
 * invalid input. Never includes internal details.
 */
@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record ApiError(String error, Map<String, String> fields) {

    public static ApiError of(String error) {
        return new ApiError(error, Map.of());
    }
}

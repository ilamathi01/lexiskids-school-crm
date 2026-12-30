
package com.schoolcrm.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record LoginResponse(

        String token,

        String username,

        String role,

        @JsonProperty("tokenType")
        String tokenType

) {

    public LoginResponse(
            String token,
            String username,
            String role
    ) {
        this(token, username, role, "Bearer");
    }
}

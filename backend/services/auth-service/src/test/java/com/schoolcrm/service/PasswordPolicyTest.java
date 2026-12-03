package com.schoolcrm.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.schoolcrm.config.PasswordConfig;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class PasswordPolicyTest {

    private static String message(String password) {
        return assertThrows(IllegalArgumentException.class,
                () -> PasswordPolicy.validate(password, "teachers01@school.test")).getMessage();
    }

    @Test
    void rejectsInvalidPasswordsWithExactMessages() {
        assertEquals("Password is required", message(null));
        assertEquals("Password is required", message(""));
        assertEquals("Password cannot contain only whitespace", message("          "));
        assertEquals("Password must be at least 8 characters", message("Ab1!xyz"));
        assertEquals("Password must not exceed 128 characters", message("a1!".repeat(43)));
        assertEquals("Password is too common or easy to guess", message("Password123"));
        assertEquals("Password is too common or easy to guess", message("aaaaaaaa"));
        assertEquals("Password is too common or easy to guess", message("12345678"));
        assertEquals("Password is too common or easy to guess", message("abcdefgh"));
        assertEquals("Password is too common or easy to guess", message("Teachers01"));
    }

    @Test
    void acceptsBoundaryAndSpacedPasswords() {
        assertDoesNotThrow(() -> PasswordPolicy.validate("Admin@123", null));
        assertDoesNotThrow(() -> PasswordPolicy.validate("correct horse battery", null));
        assertDoesNotThrow(() -> PasswordPolicy.validate("x9!".repeat(42) + "ab", null));
    }

    @Test
    void encoderSupportsLongPasswordsAndLegacyBcryptHashes() {
        PasswordEncoder encoder = new PasswordConfig().passwordEncoder();
        String longPassword = "x9!".repeat(42) + "ab";
        String hash = encoder.encode(longPassword);

        assertTrue(encoder.matches(longPassword, hash));
        assertFalse(encoder.matches(longPassword.substring(0, 72), hash));
        assertTrue(hash.length() <= 100);

        String legacy = new BCryptPasswordEncoder().encode("Admin@123");
        assertTrue(encoder.matches("Admin@123", legacy));
        assertFalse(encoder.matches("Admin@124", legacy));
    }
}

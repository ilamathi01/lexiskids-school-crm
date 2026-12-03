package com.schoolcrm.service;

import java.util.Locale;
import java.util.Set;

/** Single source of truth for rules applied to newly created or changed passwords. */
public final class PasswordPolicy {

    public static final int MIN_LENGTH = 8;
    public static final int MAX_LENGTH = 128;

    private static final Set<String> COMMON = Set.of(
            "password", "password1", "password12", "password123", "passw0rd", "p@ssw0rd",
            "12345678", "123456789", "1234567890", "11111111", "00000000", "87654321",
            "qwertyui", "qwerty123", "qwertyuiop", "abc12345", "abcd1234", "iloveyou",
            "welcome1", "welcome123", "admin123", "admin1234", "letmein1", "changeme",
            "school123", "lexiskids", "lexiskids1", "monkey123", "football1", "baseball1");

    private PasswordPolicy() {
    }

    /** @param email used to reject passwords derived from the account name; may be null */
    public static void validate(String password, String email) {
        if (password == null || password.isEmpty()) {
            throw new IllegalArgumentException("Password is required");
        }
        if (password.isBlank()) {
            throw new IllegalArgumentException("Password cannot contain only whitespace");
        }
        int length = password.codePointCount(0, password.length());
        if (length < MIN_LENGTH) {
            throw new IllegalArgumentException("Password must be at least 8 characters");
        }
        if (length > MAX_LENGTH) {
            throw new IllegalArgumentException("Password must not exceed 128 characters");
        }
        if (isPredictable(password, email)) {
            throw new IllegalArgumentException("Password is too common or easy to guess");
        }
    }

    private static boolean isPredictable(String password, String email) {
        String lower = password.toLowerCase(Locale.ROOT);
        if (COMMON.contains(lower)) {
            return true;
        }
        if (lower.chars().distinct().count() <= 2) {
            return true;
        }
        if (isSequence(lower)) {
            return true;
        }
        if (email != null) {
            String local = email.toLowerCase(Locale.ROOT).split("@", 2)[0];
            return local.length() >= 4 && lower.equals(local);
        }
        return false;
    }

    private static boolean isSequence(String s) {
        int step = s.charAt(1) - s.charAt(0);
        if (Math.abs(step) != 1) {
            return false;
        }
        for (int i = 1; i < s.length(); i++) {
            if (s.charAt(i) - s.charAt(i - 1) != step) {
                return false;
            }
        }
        return true;
    }
}

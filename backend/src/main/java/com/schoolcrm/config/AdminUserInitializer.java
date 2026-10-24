
package com.schoolcrm.config;

import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.repository.AuthUserRepository;

public class AdminUserInitializer implements CommandLineRunner {

    private final AuthUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username}")
    private String adminUsername;

    @Value("${app.admin.password}")
    private String adminPassword;

    private static final Pattern PASSWORD_PATTERN =
            Pattern.compile(
                    "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)"
                    + "(?=.*[^A-Za-z0-9\\s]).{12,}$"
            );

    public AdminUserInitializer(
            AuthUserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {

        if (adminUsername == null || adminUsername.isBlank()) {
            throw new IllegalStateException(
                    "ADMIN_USERNAME must be configured."
            );
        }

        if (adminPassword == null
                || !PASSWORD_PATTERN.matcher(adminPassword).matches()) {

            throw new IllegalStateException(
                    "Admin password must contain at least 12 characters, "
                    + "one uppercase letter, one lowercase letter, "
                    + "one number, and one special character."
            );
        }

        String username = adminUsername.trim();

        var existingUser =
                userRepository.findByUsername(username);

        if (existingUser.isPresent()) {

            AuthUser existingAdmin = existingUser.get();

            boolean matches = passwordEncoder.matches(
                    adminPassword,
                    existingAdmin.getPassword()
            );

            System.out.println(
                    "Configured admin password matches stored hash: "
                            + matches
            );

            return;
        }

        AuthUser admin = new AuthUser();

        admin.setUsername(username);
        admin.setPassword(
                passwordEncoder.encode(adminPassword)
        );
        admin.setRole("ADMIN");
        admin.setActive(true);

        userRepository.save(admin);

        System.out.println("Initial admin account created.");
    }
}

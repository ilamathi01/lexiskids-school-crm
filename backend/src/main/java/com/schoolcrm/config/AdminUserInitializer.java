
package com.schoolcrm.config;

import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.repository.AuthUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Locale;

@Component
public class AdminUserInitializer implements CommandLineRunner {

    private static final Logger logger =
            LoggerFactory.getLogger(AdminUserInitializer.class);

    private static final int MIN_PASSWORD_LENGTH = 12;

    private final AuthUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:}")
    private String adminUsername;

    @Value("${app.admin.password:}")
    private String adminPassword;

    public AdminUserInitializer(
            AuthUserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {

        boolean usernameConfigured = StringUtils.hasText(adminUsername);
        boolean passwordConfigured = StringUtils.hasText(adminPassword);

        if (!usernameConfigured && !passwordConfigured) {
            logger.info(
                    "Admin bootstrap credentials are not configured. Skipping initializer."
            );
            return;
        }

        if (!usernameConfigured || !passwordConfigured) {
            throw new IllegalStateException(
                    "Both app.admin.username and app.admin.password must be configured."
            );
        }

        String normalizedEmail =
                adminUsername.trim().toLowerCase(Locale.ROOT);

        if (adminPassword.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(
                    "Admin bootstrap password must contain at least 12 characters."
            );
        }

        if (userRepository.existsByRoleAndActiveTrue("ADMIN")) {
            logger.info(
                    "Active administrator account already exists. Bootstrap skipped."
            );
            return;
        }

        if (userRepository.existsByUsernameIgnoreCase(normalizedEmail)) {
            throw new IllegalStateException(
                    "The configured bootstrap username already exists. "
                    + "Administrator recovery must be performed explicitly."
            );
        }

        AuthUser admin = new AuthUser();
        admin.setUsername(normalizedEmail);
        admin.setFullName("System Administrator");
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setRole("ADMIN");
        admin.setActive(true);

        userRepository.save(admin);

        logger.info("Bootstrap administrator account created successfully.");
    }
}

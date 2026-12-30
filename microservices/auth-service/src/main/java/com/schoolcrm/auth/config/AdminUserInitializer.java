
package com.schoolcrm.auth.config;

import java.util.Locale;

import com.schoolcrm.auth.entity.AuthUser;
import com.schoolcrm.auth.repository.AuthUserRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Configuration
public class AdminUserInitializer implements ApplicationRunner {

    private static final Logger logger =
            LoggerFactory.getLogger(AdminUserInitializer.class);

    private static final String ADMIN_ROLE = "ADMIN";
    private static final int MAX_USERNAME_LENGTH = 100;
    private static final int MIN_PASSWORD_LENGTH = 12;

    private final AuthUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:}")
    private String adminUsername;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Value("${app.admin.full-name:System Administrator}")
    private String adminFullName;

    public AdminUserInitializer(
            AuthUserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        boolean usernameProvided =
                StringUtils.hasText(adminUsername);

        boolean passwordProvided =
                StringUtils.hasText(adminPassword);

        // Initial provisioning is optional after setup.
        if (!usernameProvided && !passwordProvided) {
            logger.info(
                    "Initial admin provisioning skipped: credentials not configured."
            );
            return;
        }

        if (!usernameProvided || !passwordProvided) {
            throw new IllegalStateException(
                    "Both APP_ADMIN_USERNAME and APP_ADMIN_PASSWORD must be configured."
            );
        }

        String normalizedUsername = adminUsername
                .trim()
                .toLowerCase(Locale.ROOT);

        validateUsername(normalizedUsername);
        validatePassword(adminPassword);

        // Do not overwrite an existing active administrator.
        if (userRepository.existsByRoleAndActiveTrue(ADMIN_ROLE)) {
            logger.info(
                    "Initial admin provisioning skipped: active administrator already exists."
            );
            return;
        }

        // Never silently change an existing account's role.
        if (userRepository.existsByUsernameIgnoreCase(
                normalizedUsername)) {

            throw new IllegalStateException(
                    "Configured admin username already exists. Verify the existing account."
            );
        }

        AuthUser admin = new AuthUser();

        admin.setUsername(normalizedUsername);
        admin.setPasswordHash(
                passwordEncoder.encode(adminPassword)
        );
        admin.setRole(ADMIN_ROLE);
        admin.setActive(true);
        admin.setFullName(resolveFullName());

        userRepository.saveAndFlush(admin);

        logger.info("Initial administrator account provisioned successfully.");
    }

    private void validateUsername(String username) {

        if (!StringUtils.hasText(username)) {
            throw new IllegalStateException(
                    "Admin username cannot be blank."
            );
        }

        if (username.length() > MAX_USERNAME_LENGTH) {
            throw new IllegalStateException(
                    "Admin username cannot exceed 100 characters."
            );
        }
    }

    private void validatePassword(String password) {

        if (password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(
                    "Admin password must contain at least 12 characters."
            );
        }

        if (password.length() > 128) {
            throw new IllegalStateException(
                    "Admin password cannot exceed 128 characters."
            );
        }
    }

    private String resolveFullName() {

        if (!StringUtils.hasText(adminFullName)) {
            return "System Administrator";
        }

        String fullName = adminFullName.trim();

        if (fullName.length() > 150) {
            throw new IllegalStateException(
                    "Admin full name cannot exceed 150 characters."
            );
        }

        return fullName;
    }
}

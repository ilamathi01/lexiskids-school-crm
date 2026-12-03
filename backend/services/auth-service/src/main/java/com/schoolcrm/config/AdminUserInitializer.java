package com.schoolcrm.config;

import com.schoolcrm.identity.entity.AuthUser;
import com.schoolcrm.identity.repository.AuthUserRepository;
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

    private static final Logger logger = LoggerFactory.getLogger(AdminUserInitializer.class);

    private final AuthUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:admin@lexiskids.com}")
    private String adminUsername;

    @Value("${app.admin.password:Admin@123}")
    private String adminPassword;

    public AdminUserInitializer(AuthUserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!StringUtils.hasText(adminUsername) || !StringUtils.hasText(adminPassword)) {
            logger.info("Admin bootstrap credentials not configured, skipping initializer.");
            return;
        }

        String normalizedEmail = adminUsername.trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByRoleAndActiveTrue("ADMIN")) {
            logger.info("Active administrator account already exists. Bootstrap skipped.");
            return;
        }

        AuthUser admin = userRepository.findByUsernameIgnoreCase(normalizedEmail).orElseGet(AuthUser::new);
        admin.setUsername(normalizedEmail);
        admin.setFullName("System Administrator");
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setRole("ADMIN");
        admin.setActive(true);

        userRepository.save(admin);
        logger.info("Bootstrap administrator account created successfully: {}", normalizedEmail);
    }
}

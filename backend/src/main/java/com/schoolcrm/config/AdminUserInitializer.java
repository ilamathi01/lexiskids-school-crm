
package com.schoolcrm.config;

import com.schoolcrm.entity.AuthUser;
import com.schoolcrm.repository.AuthUserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@Configuration
public class AdminUserInitializer implements ApplicationRunner {

    private final AuthUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:}")
    private String adminUsername;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Value("${app.admin.full-name:}")
    private String adminFullName;

    public AdminUserInitializer(
            AuthUserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        boolean usernameProvided =
            adminUsername != null && !adminUsername.isBlank();

        boolean passwordProvided =
            adminPassword != null && !adminPassword.isBlank();

        // Initial admin provisioning is optional after setup.
        if (!usernameProvided && !passwordProvided) {
            return;
        }

        if (!usernameProvided || !passwordProvided) {
            throw new IllegalStateException(
                "Both APP_ADMIN_USERNAME and APP_ADMIN_PASSWORD must be configured"
            );
        }

        String normalizedUsername =
            adminUsername.trim().toLowerCase(java.util.Locale.ROOT);

        if (normalizedUsername.length() > 100) {
            throw new IllegalStateException(
                "Admin username cannot exceed 100 characters"
            );
        }

        if (adminPassword.length() < 12) {
            throw new IllegalStateException(
                "Admin password must contain at least 12 characters"
            );
        }

        if (userRepository.existsByRoleAndActiveTrue("ADMIN")) {
            return;
        }

        if (userRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new IllegalStateException(
                "Configured admin username already exists. Verify its role and status."
            );
        }

        AuthUser admin = new AuthUser();

        admin.setUsername(normalizedUsername);
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setRole("ADMIN");
        admin.setActive(true);
        admin.setFullName(
            adminFullName == null || adminFullName.isBlank()
                ? "System Administrator"
                : adminFullName.trim()
        );

        userRepository.save(admin);
    }
}

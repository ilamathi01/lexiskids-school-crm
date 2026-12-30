
package com.schoolcrm.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class EmailService {

    private static final Logger logger =
            LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String fromEmail;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtpEmail(String toEmail, String otp) {

        logger.info("OTP email sending process started.");

        if (!StringUtils.hasText(toEmail)
                || !toEmail.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException(
                    "A valid recipient email address is required."
            );
        }

        if (!StringUtils.hasText(otp)) {
            throw new IllegalArgumentException(
                    "OTP must not be empty."
            );
        }

        if (!StringUtils.hasText(fromEmail)) {
            throw new IllegalStateException(
                    "Sender email is not configured."
            );
        }

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject(
                "School CRM - Email Verification OTP"
        );

        message.setText(
                "Hello,\n\n"
                + "Your School CRM email verification OTP is: "
                + otp + "\n\n"
                + "This OTP is valid for 5 minutes.\n"
                + "Please do not share this OTP with anyone.\n\n"
                + "Regards,\n"
                + "School CRM Team"
        );

        try {
            mailSender.send(message);

            logger.info(
                    "OTP email send request completed for recipient: {}",
                    toEmail
            );

        } catch (MailException ex) {

            logger.error(
                    "Failed to send OTP email to recipient: {}",
                    toEmail,
                    ex
            );

            throw new IllegalStateException(
                    "Unable to send verification email. Please try again later.",
                    ex
            );
        }
    }
}

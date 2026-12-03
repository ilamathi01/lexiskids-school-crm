package com.schoolcrm.lambda;

import java.util.HashMap;
import java.util.Map;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import software.amazon.awssdk.services.secretsmanager.SecretsManagerClient;

/**
 * Keeps credentials out of Lambda environment variables and Terraform state: when DB_SECRET_ARN or
 * JWT_SECRET_ARN is set, the values are read from Secrets Manager at start-up. Does nothing otherwise,
 * so containers and local runs are unaffected.
 */
public class SecretsManagerEnvironmentPostProcessor implements EnvironmentPostProcessor {

	@Override
	public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
		String dbSecretArn = environment.getProperty("DB_SECRET_ARN");
		String jwtSecretArn = environment.getProperty("JWT_SECRET_ARN");
		if (isBlank(dbSecretArn) && isBlank(jwtSecretArn)) {
			return;
		}
		Map<String, Object> values = new HashMap<>();
		try (SecretsManagerClient client = SecretsManagerClient.create()) {
			if (!isBlank(dbSecretArn)) {
				JsonNode db = new ObjectMapper().readTree(secret(client, dbSecretArn));
				values.put("spring.datasource.username", db.path("username").asText());
				values.put("spring.datasource.password", db.path("password").asText());
			}
			if (!isBlank(jwtSecretArn)) {
				values.put("app.jwt.secret", secret(client, jwtSecretArn));
			}
		} catch (Exception e) {
			throw new IllegalStateException("Could not load secrets from Secrets Manager", e);
		}
		environment.getPropertySources().addFirst(new MapPropertySource("secretsManager", values));
	}

	private static String secret(SecretsManagerClient client, String arn) {
		return client.getSecretValue(request -> request.secretId(arn)).secretString();
	}

	private static boolean isBlank(String value) {
		return value == null || value.isBlank();
	}
}

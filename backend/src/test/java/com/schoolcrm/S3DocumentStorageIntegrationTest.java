
package com.schoolcrm;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

import com.schoolcrm.service.S3DocumentStorage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

@EnabledIfEnvironmentVariable(
    named = "S3_TEST_BUCKET",
    matches = ".+"
)
class S3DocumentStorageIntegrationTest {

    @Test
    void uploadsAndDownloadsPrivateSyntheticDocument()
            throws Exception {

        String bucket = System.getenv("S3_TEST_BUCKET");
        String region = System.getenv("S3_TEST_REGION");

        String key =
            "integration-tests/" + UUID.randomUUID();

        byte[] content =
            "%PDF-synthetic-integration-test".getBytes(
                StandardCharsets.UTF_8
            );

        S3DocumentStorage storage =
            new S3DocumentStorage(bucket, region);

        try (
            S3Client client = S3Client.builder()
                .region(Region.of(region))
                .build()
        ) {

            storage.upload(
                key,
                content,
                "application/pdf"
            );

            String versionId;

            try {
                versionId = client.headObject(
                    HeadObjectRequest.builder()
                        .bucket(bucket)
                        .key(key)
                        .build()
                ).versionId();

            } catch (S3Exception exception) {

                throw new IllegalStateException(
                    "Could not inspect synthetic S3 test object: "
                        + key,
                    exception
                );
            }

            if (
                versionId == null ||
                versionId.isBlank()
            ) {
                throw new IllegalStateException(
                    "Test bucket must have versioning enabled; "
                        + "test object: " + key
                );
            }

            try {

                String url = storage.signedUrl(key);

                HttpRequest request =
                    HttpRequest.newBuilder(URI.create(url))
                        .GET()
                        .build();

                HttpResponse<byte[]> response =
                    HttpClient.newHttpClient().send(
                        request,
                        HttpResponse.BodyHandlers.ofByteArray()
                    );

                assertEquals(200, response.statusCode());

                assertArrayEquals(
                    content,
                    response.body()
                );

            } finally {

                try {
                    client.deleteObject(
                        DeleteObjectRequest.builder()
                            .bucket(bucket)
                            .key(key)
                            .versionId(versionId)
                            .build()
                    );

                } catch (S3Exception exception) {

                    throw new IllegalStateException(
                        "Could not remove synthetic S3 test object: "
                            + key,
                        exception
                    );
                }
            }
        }
    }
}

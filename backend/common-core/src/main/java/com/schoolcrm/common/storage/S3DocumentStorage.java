package com.schoolcrm.common.storage;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

@Service
public class S3DocumentStorage {

    private final String bucket;
    private final String region;

    public S3DocumentStorage(
            @Value("${app.storage.bucket:}") String bucket,
            @Value("${app.storage.region:}") String region) {
        this.bucket = bucket == null ? "" : bucket.trim();
        this.region = region == null ? "" : region.trim();
    }

    public void upload(String key, byte[] bytes, String contentType) {
        requireConfiguration();
        try (S3Client client = S3Client.builder().region(Region.of(region)).build()) {
            client.putObject(
                    PutObjectRequest.builder().bucket(bucket).key(key).contentType(contentType).build(),
                    RequestBody.fromBytes(bytes));
        }
    }

    public void delete(String key) {
        requireConfiguration();
        try (S3Client client = S3Client.builder().region(Region.of(region)).build()) {
            client.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
        }
    }

    public String signedUrl(String key) {
        return signedUrl(key, true);
    }

    public String signedUrl(String key, boolean inline) {
        requireConfiguration();
        try (S3Presigner presigner = S3Presigner.builder().region(Region.of(region)).build()) {
            GetObjectRequest request = GetObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .responseContentDisposition(inline ? "inline" : "attachment")
                    .build();
            return presigner.presignGetObject(GetObjectPresignRequest.builder()
                            .signatureDuration(Duration.ofMinutes(5))
                            .getObjectRequest(request)
                            .build())
                    .url()
                    .toString();
        }
    }

    private void requireConfiguration() {
        if (bucket.isBlank() || region.isBlank()) {
            throw new IllegalStateException("S3 document storage is not configured");
        }
    }
}

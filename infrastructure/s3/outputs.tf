output "bucket_name" {
  value = aws_s3_bucket.documents.id
}

output "aws_region" {
  value = var.aws_region
}

output "backend_role_name" {
  value = local.backend_role_name
}

output "new_instance_profile_name" {
  description = "Attach this profile to EC2 only if no existing profile is already attached."
  value       = try(aws_iam_instance_profile.backend[0].name, null)
}

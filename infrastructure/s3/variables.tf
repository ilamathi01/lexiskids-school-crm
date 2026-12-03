variable "aws_region" {
  description = "AWS region for the private document bucket."
  type        = string
}

variable "bucket_name" {
  description = "Globally unique S3 bucket name."
  type        = string
}

variable "existing_role_name" {
  description = "Existing EC2 IAM role name, or null to create a new role and instance profile."
  type        = string
  default     = null
  nullable    = true
}

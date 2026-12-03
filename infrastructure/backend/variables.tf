variable "region" {
  type    = string
  default = "ap-south-1"
}

variable "project" {
  type    = string
  default = "lexiskids"
}

variable "environment" {
  type    = string
  default = "prod"
}

variable "backend_dir" {
  description = "Path to the Maven backend directory containing services/*/target/*-lambda.zip (run ./mvnw package first)."
  type        = string
  default     = "../../backend"
}

variable "artifact_version" {
  description = "Maven project version used in the zip file names."
  type        = string
  default     = "0.0.1-SNAPSHOT"
}

variable "documents_bucket_name" {
  description = "Existing private S3 bucket for staff/expense documents (see infrastructure/s3). file-service gets read/write access."
  type        = string
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "db_allocated_storage_gb" {
  type    = number
  default = 20
}

variable "db_multi_az" {
  type    = bool
  default = false
}

variable "lambda_memory_mb" {
  type    = number
  default = 1024
}

variable "lambda_timeout_seconds" {
  description = "Must stay below the API Gateway integration limit of 30s."
  type        = number
  default     = 29
}

variable "reserved_concurrency" {
  description = "Per-function concurrency cap. Each concurrent execution holds up to 2 DB connections, so this protects the database. -1 = unreserved."
  type        = number
  default     = -1
}

variable "api_throttle_rate" {
  description = "Steady-state requests per second for the whole API."
  type        = number
  default     = 50
}

variable "api_throttle_burst" {
  type    = number
  default = 100
}

variable "log_retention_days" {
  type    = number
  default = 30
}

variable "alarm_email" {
  description = "Optional e-mail address subscribed to Lambda error alarms (must be confirmed from the inbox)."
  type        = string
  default     = ""
}

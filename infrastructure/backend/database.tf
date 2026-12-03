locals {
  # Database per service. "legacy" is the shared schema still used by staff, engagement, file and reporting
  # until those services are split; staff-service owns its DDL (DDL_AUTO=update), so invoke it first.
  databases = {
    identity   = "identity"
    student    = "student"
    attendance = "attendance"
    finance    = "finance"
    legacy     = "school_crm"
  }
}

resource "aws_db_subnet_group" "this" {
  name       = "${var.project}-${var.environment}"
  subnet_ids = aws_subnet.private[*].id
}

# The master password is generated and stored by RDS in Secrets Manager (never in Terraform state).
resource "aws_db_instance" "this" {
  for_each = local.databases

  identifier                  = "${var.project}-${var.environment}-${each.key}"
  engine                      = "postgres"
  engine_version              = "16"
  instance_class              = var.db_instance_class
  allocated_storage           = var.db_allocated_storage_gb
  storage_encrypted           = true
  db_name                     = each.value
  username                    = "crm_admin"
  manage_master_user_password = true
  db_subnet_group_name        = aws_db_subnet_group.this.name
  vpc_security_group_ids      = [aws_security_group.database.id]
  publicly_accessible         = false
  multi_az                    = var.db_multi_az
  backup_retention_period     = 7
  deletion_protection         = true
  skip_final_snapshot         = false
  final_snapshot_identifier   = "${var.project}-${var.environment}-${each.key}-final"
  auto_minor_version_upgrade  = true
}

ephemeral "random_password" "jwt" {
  length  = 64
  special = false
}

resource "aws_secretsmanager_secret" "jwt" {
  name                    = "${var.project}/${var.environment}/jwt-secret"
  recovery_window_in_days = 7
}

resource "aws_secretsmanager_secret_version" "jwt" {
  secret_id                = aws_secretsmanager_secret.jwt.id
  secret_string_wo         = ephemeral.random_password.jwt.result
  secret_string_wo_version = 1 # bump to rotate
}

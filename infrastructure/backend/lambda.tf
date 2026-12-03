locals {
  api_url = aws_apigatewayv2_api.this.api_endpoint

  services = {
    auth = {
      db       = "identity"
      prefixes = ["/api/auth", "/api/admin"]
    }
    student = {
      db       = "student"
      prefixes = ["/api/students", "/api/parents", "/api/daycare", "/api/tuition"]
    }
    staff = {
      db       = "staff"
      prefixes = ["/api/staff", "/api/salaries"]
    }
    attendance = {
      db       = "attendance"
      prefixes = ["/api/attendance"]
    }
    finance = {
      db = "finance"
      # /api/finance/summary is called by reporting; it is still protected by the caller's JWT and role rules.
      prefixes = ["/api/fees", "/api/fee-payments", "/api/expenses", "/api/finance/summary"]
    }
    engagement = {
      db       = "engagement"
      prefixes = ["/api/enquiries", "/api/messages", "/api/calendar"]
    }
    # Reporting owns no data (no db): it aggregates the other services over REST.
    reporting = {
      db       = null
      prefixes = ["/api/dashboard", "/api/reports"]
    }
    file = {
      db       = "files"
      s3       = true
      prefixes = ["/api/staff/files", "/api/expenses/attachments"]
    }
  }

  routes = merge([
    for name, svc in local.services : {
      for p in flatten([for prefix in svc.prefixes : [prefix, "${prefix}/{proxy+}"]]) : "${name}|${p}" => { service = name, path = p }
    }
  ]...)
}

resource "aws_s3_bucket" "artifacts" {
  bucket_prefix = "${var.project}-${var.environment}-lambda-"
}

resource "aws_s3_bucket_public_access_block" "artifacts" {
  bucket                  = aws_s3_bucket.artifacts.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_object" "code" {
  for_each = local.services

  bucket      = aws_s3_bucket.artifacts.id
  key         = "${each.key}-service/${filesha256("${var.backend_dir}/services/${each.key}-service/target/${each.key}-service-${var.artifact_version}-lambda.zip")}.zip"
  source      = "${var.backend_dir}/services/${each.key}-service/target/${each.key}-service-${var.artifact_version}-lambda.zip"
  source_hash = filemd5("${var.backend_dir}/services/${each.key}-service/target/${each.key}-service-${var.artifact_version}-lambda.zip")
}

data "aws_iam_policy_document" "assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda" {
  for_each           = local.services
  name               = "${var.project}-${var.environment}-${each.key}"
  assume_role_policy = data.aws_iam_policy_document.assume.json
}

resource "aws_iam_role_policy_attachment" "vpc_access" {
  for_each   = local.services
  role       = aws_iam_role.lambda[each.key].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

data "aws_iam_policy_document" "service" {
  for_each = local.services

  statement {
    sid     = "ReadOwnSecrets"
    actions = ["secretsmanager:GetSecretValue"]
    resources = concat(
      each.value.db == null ? [] : [aws_db_instance.this[each.value.db].master_user_secret[0].secret_arn],
      [aws_secretsmanager_secret.jwt.arn],
    )
  }

  dynamic "statement" {
    for_each = lookup(each.value, "s3", false) ? [1] : []
    content {
      sid       = "Documents"
      actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
      resources = ["arn:aws:s3:::${var.documents_bucket_name}/*"]
    }
  }
}

resource "aws_iam_role_policy" "service" {
  for_each = local.services
  name     = "service"
  role     = aws_iam_role.lambda[each.key].id
  policy   = data.aws_iam_policy_document.service[each.key].json
}

resource "aws_cloudwatch_log_group" "lambda" {
  for_each          = local.services
  name              = "/aws/lambda/${var.project}-${var.environment}-${each.key}"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "this" {
  for_each = local.services

  function_name = "${var.project}-${var.environment}-${each.key}"
  role          = aws_iam_role.lambda[each.key].arn
  runtime       = "java21"
  architectures = ["arm64"]
  handler       = "com.schoolcrm.StreamLambdaHandler::handleRequest"
  memory_size   = var.lambda_memory_mb
  timeout       = var.lambda_timeout_seconds

  s3_bucket        = aws_s3_object.code[each.key].bucket
  s3_key           = aws_s3_object.code[each.key].key
  source_code_hash = filebase64sha256("${var.backend_dir}/services/${each.key}-service/target/${each.key}-service-${var.artifact_version}-lambda.zip")

  # SnapStart needs a published version; API Gateway invokes the "live" alias below.
  publish                        = true
  reserved_concurrent_executions = var.reserved_concurrency

  snap_start {
    apply_on = "PublishedVersions"
  }

  vpc_config {
    subnet_ids         = aws_subnet.private[*].id
    security_group_ids = [aws_security_group.lambda.id]
  }

  environment {
    variables = merge(
      {
        SERVICE_NAME                               = "${each.key}-service"
        JWT_SECRET_ARN                             = aws_secretsmanager_secret.jwt.arn
        DDL_AUTO                                   = "validate"
        SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE = "2"
        SPRING_DATASOURCE_HIKARI_MINIMUM_IDLE      = "0"
        STUDENT_SERVICE_URL                        = local.api_url
        ATTENDANCE_SERVICE_URL                     = local.api_url
        FINANCE_SERVICE_URL                        = local.api_url
        STAFF_SERVICE_URL                          = local.api_url
        ENGAGEMENT_SERVICE_URL                     = local.api_url
        JAVA_TOOL_OPTIONS                          = "-XX:+TieredCompilation -XX:TieredStopAtLevel=1 -Duser.timezone=UTC"
      },
      each.value.db == null ? {} : {
        DB_URL        = "jdbc:postgresql://${aws_db_instance.this[each.value.db].endpoint}/${local.databases[each.value.db]}?sslmode=require"
        DB_SECRET_ARN = aws_db_instance.this[each.value.db].master_user_secret[0].secret_arn
      },
      lookup(each.value, "s3", false) ? { AWS_S3_BUCKET = var.documents_bucket_name } : {}
    )
  }

  depends_on = [
    aws_cloudwatch_log_group.lambda,
    aws_iam_role_policy_attachment.vpc_access,
    aws_iam_role_policy.service,
    aws_secretsmanager_secret_version.jwt,
  ]
}

resource "aws_lambda_alias" "live" {
  for_each         = local.services
  name             = "live"
  function_name    = aws_lambda_function.this[each.key].function_name
  function_version = aws_lambda_function.this[each.key].version
}

resource "aws_lambda_permission" "api" {
  for_each      = local.services
  statement_id  = "AllowApiGateway"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.this[each.key].function_name
  qualifier     = aws_lambda_alias.live[each.key].name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.this.execution_arn}/*/*"
}

resource "aws_sns_topic" "alarms" {
  name = "${var.project}-${var.environment}-alarms"
}

resource "aws_sns_topic_subscription" "email" {
  count     = var.alarm_email == "" ? 0 : 1
  topic_arn = aws_sns_topic.alarms.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

resource "aws_cloudwatch_metric_alarm" "errors" {
  for_each            = local.services
  alarm_name          = "${var.project}-${var.environment}-${each.key}-errors"
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.this[each.key].function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 5
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alarms.arn]
}

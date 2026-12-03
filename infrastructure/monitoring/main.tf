terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.100"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.4"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  type = string
}

variable "site_url" {
  type = string
}

variable "instance_id" {
  type = string
}

variable "db_identifier" {
  type = string
}

data "aws_iam_policy_document" "lambda_trust" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_cloudwatch_log_group" "health" {
  name              = "/aws/lambda/lexiskids-health-check"
  retention_in_days = 14
}

resource "aws_iam_role" "health" {
  name               = "lexiskids-health-check"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy" "health_logs" {
  role = aws_iam_role.health.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
      Resource = "${aws_cloudwatch_log_group.health.arn}:*"
    }]
  })
}

data "archive_file" "health" {
  type        = "zip"
  source_file = "${path.module}/health.mjs"
  output_path = "${path.module}/.terraform/health.zip"
}

resource "aws_lambda_function" "health" {
  function_name    = "lexiskids-health-check"
  role             = aws_iam_role.health.arn
  runtime          = "nodejs22.x"
  handler          = "health.handler"
  filename         = data.archive_file.health.output_path
  source_code_hash = data.archive_file.health.output_base64sha256
  timeout          = 15
  environment {
    variables = { SITE_URL = var.site_url }
  }
  depends_on = [aws_iam_role_policy.health_logs]
}

resource "aws_cloudwatch_event_rule" "health" {
  name                = "lexiskids-health-check"
  schedule_expression = "rate(5 minutes)"
}

resource "aws_cloudwatch_event_target" "health" {
  rule = aws_cloudwatch_event_rule.health.name
  arn  = aws_lambda_function.health.arn
  retry_policy {
    maximum_retry_attempts       = 0
    maximum_event_age_in_seconds = 60
  }
}

resource "aws_lambda_permission" "events" {
  statement_id  = "AllowEventBridge"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.health.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.health.arn
}

resource "aws_sns_topic" "alerts" {
  name = "lexiskids-monitoring-alerts"
}

resource "aws_cloudwatch_metric_alarm" "health" {
  alarm_name          = "lexiskids-website-health"
  alarm_description   = "Two failed or missing five-minute website health checks."
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 2
  datapoints_to_alarm = 2
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "breaching"
  dimensions          = { FunctionName = aws_lambda_function.health.function_name }
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "instance" {
  alarm_name          = "lexiskids-ec2-status"
  alarm_description   = "EC2 instance status checks are failing."
  namespace           = "AWS/EC2"
  metric_name         = "StatusCheckFailed"
  statistic           = "Maximum"
  period              = 300
  evaluation_periods  = 2
  datapoints_to_alarm = 2
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "breaching"
  dimensions          = { InstanceId = var.instance_id }
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "lexiskids-monitoring"
  dashboard_body = jsonencode({
    widgets = [
      {
        type = "metric", x = 0, y = 0, width = 12, height = 6
        properties = {
          title = "Website health check", region = var.aws_region, period = 300, stat = "Sum"
          metrics = [["AWS/Lambda", "Errors", "FunctionName", aws_lambda_function.health.function_name],
          [".", "Invocations", ".", "."]]
        }
      },
      {
        type = "metric", x = 12, y = 0, width = 12, height = 6
        properties = {
          title   = "EC2 status", region = var.aws_region, period = 300, stat = "Maximum"
          metrics = [["AWS/EC2", "StatusCheckFailed", "InstanceId", var.instance_id]]
        }
      },
      {
        type = "metric", x = 0, y = 6, width = 12, height = 6
        properties = {
          title   = "RDS free storage", region = var.aws_region, period = 300, stat = "Minimum"
          metrics = [["AWS/RDS", "FreeStorageSpace", "DBInstanceIdentifier", var.db_identifier]]
        }
      }
    ]
  })
}

output "alerts_topic_arn" {
  value = aws_sns_topic.alerts.arn
}

output "dashboard_name" {
  value = aws_cloudwatch_dashboard.main.dashboard_name
}

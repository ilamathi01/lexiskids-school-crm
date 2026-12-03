output "api_url" {
  description = "Base URL for the frontend (VITE_API_URL or equivalent)."
  value       = aws_apigatewayv2_api.this.api_endpoint
}

output "lambda_functions" {
  value = { for name, fn in aws_lambda_function.this : name => fn.function_name }
}

output "database_endpoints" {
  value = { for name, db in aws_db_instance.this : name => db.endpoint }
}

output "alarm_topic_arn" {
  value = aws_sns_topic.alarms.arn
}

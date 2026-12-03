# Website monitoring

This separate Terraform stack schedules a Lambda every five minutes to check the
public website and the backend/database health endpoint. Two consecutive failures
or missing checks trigger a CloudWatch alarm. A second alarm monitors EC2 status.
The dashboard also shows RDS free storage. Lambda logs are retained for 14 days.
The Spring application remains on EC2; this Lambda is only a health probe.

The SNS topic has **no subscription by default**. To receive alerts, add an email
subscription to `lexiskids-monitoring-alerts` in the AWS SNS console in the
deployment region and confirm the email. Until confirmation,
alarms are visible in CloudWatch but no email is delivered. The probe does not test
authenticated workflows or individual business transactions.

Review current AWS pricing and free-tier usage before applying: Lambda, EventBridge,
CloudWatch, SNS and log storage can incur charges. Keep Terraform state and plans
secure; they are ignored by Git. This stack does not create Kafka.

Set `aws_region`, `site_url` (HTTPS origin only), `instance_id`, and `db_identifier`
in an ignored `terraform.tfvars`, then run `terraform init`, `terraform validate`,
`terraform plan -out=tfplan`, review `terraform show tfplan`, and only then
`terraform apply tfplan`. Never put credentials into variables or source control.

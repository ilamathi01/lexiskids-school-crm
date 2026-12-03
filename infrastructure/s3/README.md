# Private S3 storage infrastructure

This configuration creates a private, versioned S3 bucket with SSE-S3 encryption
and grants a backend EC2 role object read, write, and delete access to that bucket.
It does not migrate files, connect the application to S3, or remove Supabase.
Versioning incurs storage charges and is not a substitute for an independent backup.

## Before applying

Install Terraform and authenticate to the intended AWS account using an approved
AWS profile or role. Do not put credentials in configuration, state, or Git.
Confirm the account, region, globally unique bucket name, and whether the production
EC2 instance already has an IAM role. The applying identity needs permissions to
create the S3 and IAM resources.

If EC2 already has a role, provide its **role name** as `existing_role_name`. The
configuration adds a policy to that role and does not replace the instance profile.
If there is no role, omit that variable to create a role and instance profile;
attach the resulting profile to EC2 separately after reviewing the plan. Do not
replace an existing instance profile without assessing its other permissions.

Create a local `terraform.tfvars` (ignored by Git), for example:

```hcl
aws_region         = "ap-south-1"
bucket_name        = "replace-with-a-globally-unique-bucket-name"
existing_role_name = "replace-with-existing-ec2-role-name"
```

Omit `existing_role_name` when creating a new role. In this directory run:

```sh
terraform init
terraform validate
terraform plan -out=tfplan
terraform show tfplan
terraform apply tfplan
```

Review the plan and account before applying. `tfplan` may contain sensitive
information and must not be committed. Terraform state is local by default;
protect and back it up, or configure a secured shared state backend before
collaborating. Do not edit or delete the state to manage existing resources.
Bucket deletion is guarded by `prevent_destroy`; changing that guard can permit
data loss. Terraform does not configure S3 lifecycle expiration or backups.

When a new instance profile was created, attach the output
`new_instance_profile_name` to the EC2 instance using the EC2 console or approved
automation. If an existing role was supplied, ensure it is already attached to the
intended EC2 instance. Share the output bucket name and region for application
configuration; never share AWS credentials or session tokens.

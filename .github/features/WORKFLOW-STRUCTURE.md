# Feature-wise workflows

Each feature's workflow definition is also organized under:

`.github/features/<feature>/workflows/feature.yml`

GitHub Actions automatically discovers workflows only when the workflow YAML is directly inside `.github/workflows/`; it does not discover workflow files nested inside feature folders. For that reason, runnable entrypoint files are retained in `.github/workflows/feature-<feature>.yml`. Keep the feature-folder copy and the active entrypoint synchronized when changing a workflow.

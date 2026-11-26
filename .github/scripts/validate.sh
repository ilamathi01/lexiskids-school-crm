
name: LexisKids CI

on:
  push:
    branches:
      - master
  pull_request:
    branches:
      - master
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: lexiskids-${{ github.ref }}
  cancel-in-progress: true

jobs:
  validate:
    name: Validate Frontend and Backend
    runs-on: ubuntu-latest

    outputs:
      validation_outcome: ${{ steps.validation.outcome }}

    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_DB: schoolcrm_test
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -U postgres -d schoolcrm_test"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    env:
      SPRING_DATASOURCE_URL: jdbc:postgresql://localhost:5432/schoolcrm_test
      SPRING_DATASOURCE_USERNAME: postgres
      SPRING_DATASOURCE_PASSWORD: postgres
      APP_JWT_SECRET: ${{ secrets.CI_JWT_SECRET }}

    steps:
      - name: Checkout repository
        uses: actions/checkout@v7
        with:
          persist-credentials: false

      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: frontend/package-lock.json

      - name: Setup Java
        uses: actions/setup-java@v6
        with:
          distribution: temurin
          java-version: 21
          cache: maven

      - name: Verify PostgreSQL connection
        shell: bash
        run: |
          for i in {1..30}; do
            if pg_isready \
              -h localhost \
              -p 5432 \
              -U postgres \
              -d schoolcrm_test; then
              echo "PostgreSQL is ready"
              exit 0
            fi

            echo "Waiting for PostgreSQL..."
            sleep 2
          done

          echo "PostgreSQL did not become ready"
          exit 1

      - name: Verify required configuration
        shell: bash
        run: |
          if [ -z "$APP_JWT_SECRET" ]; then
            echo "Missing GitHub secret: CI_JWT_SECRET"
            exit 1
          fi

      - name: Run validation
        id: validation
        shell: bash
        run: |
          chmod +x .github/scripts/validate.sh
          .github/scripts/validate.sh

      - name: Upload validation diagnostics
        if: always()
        uses: actions/upload-artifact@v6
        with:
          name: lexiskids-validation-${{ github.run_id }}
          path: ${{ runner.temp }}/lexiskids-diagnostics.log
          if-no-files-found: warn
          retention-days: 7

  ai-repair:
    name: AI Repair
    needs: validate

    if: >-
      always() &&
      needs.validate.outputs.validation_outcome == 'failure' &&
      github.event_name != 'pull_request' &&
      github.ref == 'refs/heads/master'

    runs-on: ubuntu-latest

    permissions:
      contents: write
      pull-requests: write

    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_DB: schoolcrm_test
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -U postgres -d schoolcrm_test"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    env:
      SPRING_DATASOURCE_URL: jdbc:postgresql://localhost:5432/schoolcrm_test
      SPRING_DATASOURCE_USERNAME: postgres
      SPRING_DATASOURCE_PASSWORD: postgres
      APP_JWT_SECRET: ${{ secrets.CI_JWT_SECRET }}

    steps:
      - name: Checkout repository
        uses: actions/checkout@v7
        with:
          ref: master
          persist-credentials: true

      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: frontend/package-lock.json

      - name: Setup Java
        uses: actions/setup-java@v6
        with:
          distribution: temurin
          java-version: 21
          cache: maven

      - name: Setup Python
        uses: actions/setup-python@v7
        with:
          python-version: "3.12"

      - name: Install OpenAI SDK
        run: pip install openai

      - name: Download validation diagnostics
        uses: actions/download-artifact@v7
        with:
          name: lexiskids-validation-${{ github.run_id }}
          path: diagnostics

      - name: Run AI repair
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
          OPENAI_MODEL: ${{ vars.OPENAI_MODEL }}
          DIAGNOSTICS_PATH: diagnostics/lexiskids-diagnostics.log
        run: |
          python .github/scripts/ai_repair.py

      - name: Create repair branch and commit
        if: success()
        shell: bash
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

          BRANCH="automation/lexiskids-ai-repair-${{ github.run_id }}"

          git checkout -b "$BRANCH"

          git add -- \
            frontend/src \
            backend/src/main/java \
            backend/src/test/java

          if git diff --cached --quiet; then
            echo "No source changes generated."
            exit 1
          fi

          git commit -m "fix: AI-generated CI repair"
          git push origin "HEAD:$BRANCH"

      - name: Create Pull Request
        if: success()
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          gh pr create \
            --base master \
            --head "automation/lexiskids-ai-repair-${{ github.run_id }}" \
            --title "AI-generated CI repair" \
            --body "This PR contains an AI-generated repair. Please review all changes and CI results before merging."

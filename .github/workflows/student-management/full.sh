
name: Student Management - Full Tests

on:
  workflow_dispatch:

  pull_request:
    paths:
      - "frontend/src/components/students/**"
      - "frontend/src/data/students.ts"
      - "frontend/src/lib/student-profile.ts"
      - "frontend/src/lib/student-store.ts"
      - "frontend/src/test/student-profile.test.ts"
      - "frontend/package.json"
      - "frontend/package-lock.json"
      - "backend/src/main/java/com/schoolcrm/controller/StudentController.java"
      - "backend/src/main/java/com/schoolcrm/service/StudentService.java"
      - "backend/src/main/java/com/schoolcrm/dto/Student*.java"
      - "backend/src/main/java/com/schoolcrm/repository/StudentRepository.java"
      - "backend/src/test/**"
      - ".github/workflows/student-management/full.yml"

permissions:
  contents: read

jobs:
  frontend-test:
    name: Student Management React Tests
    runs-on: ubuntu-latest

    defaults:
      run:
        working-directory: frontend

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
          cache-dependency-path: frontend/package-lock.json

      - name: Install frontend dependencies
        run: npm ci

      - name: Run frontend tests
        run: npm test -- --run

  backend-test:
    name: Student Management Spring Boot Tests
    runs-on: ubuntu-latest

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

    defaults:
      run:
        working-directory: backend

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Java 21
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "21"
          cache: maven

      - name: Make Maven wrapper executable
        run: chmod +x ./mvnw

      - name: Run backend tests
        env:
          SPRING_DATASOURCE_URL: jdbc:postgresql://localhost:5432/schoolcrm_test
          SPRING_DATASOURCE_USERNAME: postgres
          SPRING_DATASOURCE_PASSWORD: postgres
        run: ./mvnw -B test

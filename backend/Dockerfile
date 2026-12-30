FROM maven:3.9-eclipse-temurin-21 AS build
ARG SERVICE_NAME
WORKDIR /workspace

COPY pom.xml ./
COPY common-core/pom.xml common-core/pom.xml
COPY api-gateway/pom.xml api-gateway/pom.xml
COPY auth-service/pom.xml auth-service/pom.xml
COPY academic-service/pom.xml academic-service/pom.xml
COPY finance-service/pom.xml finance-service/pom.xml
COPY hr-reporting-service/pom.xml hr-reporting-service/pom.xml

RUN mvn -B -pl ${SERVICE_NAME} -am dependency:go-offline || true

COPY common-core/src common-core/src
COPY ${SERVICE_NAME}/src ${SERVICE_NAME}/src

RUN mvn -B -pl ${SERVICE_NAME} -am -DskipTests package

FROM eclipse-temurin:21-jre-jammy
ARG SERVICE_NAME
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system spring && useradd --system --gid spring spring

ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -XX:MaxRAMPercentage=75.0 -Xss256k -XX:+ExitOnOutOfMemoryError"

COPY --from=build --chown=spring:spring /workspace/${SERVICE_NAME}/target/*.jar app.jar
USER spring

ENTRYPOINT ["java", "-jar", "app.jar"]

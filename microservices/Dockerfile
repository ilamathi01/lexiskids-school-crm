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

COPY common-core/src common-core/src
COPY ${SERVICE_NAME}/src ${SERVICE_NAME}/src

RUN mvn -B -pl ${SERVICE_NAME} -am -DskipTests clean package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
ARG SERVICE_NAME
COPY --from=build /workspace/${SERVICE_NAME}/target/*.jar app.jar

ENTRYPOINT ["java", "-jar", "app.jar"]

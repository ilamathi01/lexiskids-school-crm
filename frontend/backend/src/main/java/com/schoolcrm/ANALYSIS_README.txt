SchoolCRM backend archive - analysis notes

Changes applied:
1. Removed four accidental empty entries under schoolcrm/controller/ whose filenames were fragments of Java statements.
2. Added @Component to AdminUserInitializer so Spring can discover the CommandLineRunner, provided its required app.admin.username and app.admin.password properties are configured.

Important limits:
- The supplied ZIP does not include pom.xml, application.properties/application.yml, or the frontend source.
- Therefore this archive cannot be built or verified as a complete runnable project on its own.
- The `Error: aborted` Node.js message is emitted by a Node HTTP server and cannot be diagnosed or fixed conclusively from this backend-only archive.
- SecurityConfig already permits POST /api/auth/login and permits authenticated GET /api/dashboard/summary; that alone does not cause frontend navigation.
- JWT signing requires app.jwt.secret to be Base64-encoded and decode to at least 32 bytes; app.jwt.expiration-ms must also be configured.

Recommended layout for a Maven project:
src/main/java/com/schoolcrm/...
src/main/resources/application.properties
pom.xml

Build/run (from the directory containing pom.xml):
mvn clean package
mvn spring-boot:run

After starting the backend, test:
POST http://localhost:8080/api/auth/login
GET  http://localhost:8080/api/dashboard/summary
For the GET request, send `Authorization: Bearer <token>` from the successful login response.

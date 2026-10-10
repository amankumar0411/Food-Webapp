# Stage 1: Build the application using Maven
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app

# Copy the pom.xml and source code.
# ca.pe[m] is optional: if you add Aiven's CA certificate next to the pom, it is imported
# into a truststore below (see DB_TLS.md). The glob keeps the build working when it is absent.
COPY pom.xml ca.pe[m] ./
COPY src ./src

# Package the application (skip tests for faster build in docker)
RUN mvn clean package -DskipTests

# Build a truststore for verified database TLS. Stays an empty directory if no ca.pem was provided.
RUN mkdir -p /app/truststore && \
    if [ -f ca.pem ]; then \
      keytool -importcert -noprompt -trustcacerts -alias aiven-ca -file ca.pem \
        -keystore /app/truststore/truststore.jks -storepass changeit; \
    fi

# Stage 2: Create the runtime image
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Copy the built jar and truststore from the build stage
COPY --from=build /app/target/*.jar app.jar
COPY --from=build /app/truststore /app/truststore

# Expose the default Spring Boot port
EXPOSE 8080

# Run the jar file
ENTRYPOINT ["java", "-jar", "app.jar"]

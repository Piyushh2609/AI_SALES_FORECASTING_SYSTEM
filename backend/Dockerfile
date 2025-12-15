# ---------- Build Stage ----------
FROM maven:3.8.8-openjdk-11 AS build
WORKDIR /app

# Copy pom first (for cache)
COPY pom.xml .
COPY .mvn .mvn
RUN mvn -B -q -ntp dependency:go-offline

# Copy source code
COPY src ./src

# Package Spring Boot application
RUN mvn -B -q -DskipTests package spring-boot:repackage

# ---------- Run Stage ----------
FROM eclipse-temurin:11-jre-jammy
WORKDIR /app

# Copy built jar
COPY --from=build /app/target/*.jar app.jar

# Folder for your XGBoost models (your backend uses /models)
RUN mkdir -p /app/models
VOLUME ["/app/models"]

EXPOSE 8080

ENTRYPOINT ["java", "-Xms256m", "-Xmx1g", "-jar", "/app/app.jar"]

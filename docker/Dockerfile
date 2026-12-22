# Stage 1: Build Angular
FROM node:24 AS frontend-build

WORKDIR /build/frontend

COPY frontend/package*.json ./

RUN npm install -g npm@12.0.1
RUN npm ci

COPY frontend/ ./

RUN npm run build -- --configuration production


# Stage 2: Build Spring Boot
FROM maven:3.9-eclipse-temurin-21 AS backend-build

WORKDIR /build/backend

COPY backend/music-fever/pom.xml ./

RUN mvn -B dependency:go-offline

COPY backend/music-fever/src ./src

COPY --from=frontend-build /build/frontend/dist/frontend/browser/ \
    ./src/main/resources/static/

RUN mvn -B -DskipTests package && cp target/music-fever-*.jar /build/backend/app.jar


# Stage 3: Runtime
FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=backend-build /build/backend/app.jar app.jar

COPY docker/entrypoint.sh ./entrypoint.sh

RUN sed -i 's/\r$//' entrypoint.sh

ENV SPRING_PROFILES_ACTIVE=docker

EXPOSE 443

ENTRYPOINT ["/bin/sh", "/app/entrypoint.sh"]
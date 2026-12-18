# Stage 1: build the Angular client
FROM node:24 AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npx ng build

# Stage 2: build the Spring Boot server with the client bundled in
FROM eclipse-temurin:25-jdk AS server
WORKDIR /server
COPY server/ ./
COPY --from=client /client/dist/client/browser/ src/main/resources/static/
RUN chmod +x mvnw && ./mvnw -q -DskipTests package

# Stage 3: small runtime image
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=server /server/target/*.jar app.jar
ENV JAVA_TOOL_OPTIONS="-Xmx350m"
EXPOSE 8080
CMD ["sh", "-c", "java -Dserver.port=${PORT:-8080} -jar app.jar"]

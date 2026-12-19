# One image with the API and the web app on the same origin (ADR 0012).

# 1. Web app: static files of the PWA.
FROM node:24-alpine AS web
WORKDIR /repo
# Corepack does not support pnpm 12 (ADR 0002), so it is installed with npm.
RUN npm install -g pnpm@12.30.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/content-schema/package.json packages/content-schema/
COPY packages/lesson-engine/package.json packages/lesson-engine/
RUN pnpm install --frozen-lockfile --filter "@fluenture/web..."
COPY apps/web apps/web
COPY packages packages
COPY content content
RUN pnpm --filter @fluenture/web build

# 2. API: the Spring Boot jar, with the web app as its static files.
FROM eclipse-temurin:21-jdk AS api
WORKDIR /api
COPY apps/api/gradlew apps/api/settings.gradle.kts apps/api/build.gradle.kts ./
COPY apps/api/gradle gradle
RUN ./gradlew --no-daemon dependencies > /dev/null
COPY apps/api/src src
COPY --from=web /repo/apps/web/dist src/main/resources/static
RUN ./gradlew --no-daemon bootJar -x test

# 3. Runtime: a small JRE, a non-root user.
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S app && adduser -S app -G app
USER app
WORKDIR /app
COPY --from=api /api/build/libs/app.jar app.jar
# Fits a 512 MB instance: bounded heap, serial GC, quick startup over peak speed.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1" \
    SPRING_PROFILES_ACTIVE=prod
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]

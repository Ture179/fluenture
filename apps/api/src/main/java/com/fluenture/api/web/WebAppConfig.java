package com.fluenture.api.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves the web app (built into classpath:/static by the Docker image) on the same origin as
 * the API, so the session cookie works without a custom domain (ADR 0012).
 */
@Configuration(proxyBeanMethods = false)
public class WebAppConfig implements WebMvcConfigurer {

    private static final Resource INDEX = new ClassPathResource("static/index.html");

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String path, Resource location) throws IOException {
                        Resource file = location.createRelative(path);
                        if (file.exists() && file.isReadable()) return file;
                        // App routes such as /learn/... get the app shell; missing files and API paths 404.
                        boolean appRoute = !path.startsWith("api/") && !path.contains(".");
                        return appRoute && INDEX.exists() ? INDEX : null;
                    }
                });
    }

    /** Hashed assets never change; everything else (index.html, sw.js) must be revalidated. */
    @Bean
    OncePerRequestFilter webAppCacheHeaders() {
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
                    throws ServletException, IOException {
                String path = request.getRequestURI();
                if (!path.startsWith("/api/") && !path.startsWith("/actuator/")) {
                    response.setHeader(
                            "Cache-Control",
                            path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
                }
                chain.doFilter(request, response);
            }
        };
    }
}

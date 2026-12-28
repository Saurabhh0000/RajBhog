package com.rajbhog.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

@Configuration
public class CorsConfig {

        @Bean
        public CorsFilter corsFilter() {
                CorsConfiguration config = new CorsConfiguration();

                // 👇 FRONTEND ORIGIN
                config.setAllowedOrigins(List.of(
                                "http://localhost:5173",
                                "https://rajbhog-store.netlify.app"));

                // 👇 ALLOW ALL COMMON METHODS
                config.setAllowedMethods(List.of(
                                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));

                // 👇 ALLOW HEADERS (VERY IMPORTANT FOR JWT & SSE)
                config.setAllowedHeaders(List.of(
                                "Authorization",
                                "Content-Type",
                                "Accept",
                                "Cache-Control",
                                "Idempotency-Key"));

                config.setExposedHeaders(List.of("Content-Disposition"));

                config.setAllowCredentials(true);

                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

                source.registerCorsConfiguration("/**", config);

                return new CorsFilter(source);
        }
}

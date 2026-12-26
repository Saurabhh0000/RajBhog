package com.rajbhog.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.rajbhog.security.JwtAuthFilter;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        // Disable CSRF (API based)
        http
                .cors(cors -> {
                })
                .csrf(csrf -> csrf.disable())

                // Stateless session (JWT)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // Authorization rules
                .authorizeHttpRequests(auth -> auth

                        // Public APIs
                        .requestMatchers(
                                "/api/auth/**",
                                "/api/contact",
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/actuator/health")
                        .permitAll()

                        // Public READ-ONLY catalog & storefront APIs
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/categories/**",
                                "/api/products/**",
                                "/api/variants/**",
                                "/api/reviews/variant/**",
                                "/api/store-reviews/public/**",
                                "/api/settings/public",
                                "/api/coupons/public-banners",
                                "/api/uploads/images/**")
                        .permitAll()

                        // Admin mutations on catalog endpoints
                        .requestMatchers("/api/categories/**", "/api/products/**", "/api/variants/**")
                        .hasRole("ADMIN")

                        // CUSTOMER APIs
                        .requestMatchers(
                                "/api/profile/**",
                                "/api/cart/**",
                                "/api/orders/**",
                                "/api/reviews/**",
                                "/api/store-reviews/**",
                                "/api/user/coupons/**")
                        .hasRole("CUSTOMER")

                        // ADMIN APIs
                        .requestMatchers("/api/admin/**")
                        .hasRole("ADMIN")

                        // DELIVERY BOY APIs
                        .requestMatchers("/api/delivery/**")
                        .hasRole("DELIVERY_BOY")

                        .anyRequest().authenticated())

                // 🔥 REGISTER JWT FILTER (MOST IMPORTANT LINE)
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}

package com.rajbhog.security;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.rajbhog.entity.User;
import com.rajbhog.enums.Role;
import com.rajbhog.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final CookieService cookieService;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String header = request.getHeader("Authorization");
        String token = null;

        if (header != null && header.startsWith("Bearer ")) {
            token = header.substring(7);
        } else {
            token = cookieService.extractAuthCookie(request);
        }

        if (token != null) {

            if (jwtService.isValid(token)) {

                String email = jwtService.getEmail(token);
                String role = jwtService.getRole(token);

                // Immediately block deactivated delivery partners on every API call (including SSE)
                if (Role.DELIVERY_BOY.name().equals(role)) {
                    Optional<User> riderOpt = userRepository.findByEmail(email);
                    if (riderOpt.isEmpty() || !riderOpt.get().isActiveAccount()) {
                        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        response.setContentType("application/json");
                        response.setCharacterEncoding("UTF-8");
                        response.getWriter().write(
                                "{\"code\":\"ACCOUNT_DEACTIVATED\",\"message\":\"Your delivery partner account has been deactivated. Please contact the store admin.\"}"
                        );
                        return;
                    }
                }

                UsernamePasswordAuthenticationToken auth =
                        new UsernamePasswordAuthenticationToken(
                                email,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + role))
                        );

                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }

        filterChain.doFilter(request, response);
    }
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        boolean isGet = "GET".equalsIgnoreCase(request.getMethod());

        return path.startsWith("/api/auth/")
            || path.startsWith("/api/public/visitors/")
            || (isGet && (path.startsWith("/api/categories")
                || path.startsWith("/api/products")
                || path.startsWith("/api/variants")
                || path.equals("/api/settings/public")
                || path.equals("/api/coupons/public-banners")
                || path.startsWith("/api/uploads/images/")))
            || path.startsWith("/v3/api-docs")
            || path.startsWith("/swagger-ui");
    }

}

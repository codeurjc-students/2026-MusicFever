package com.musicfever.music_fever.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.musicfever.music_fever.security.SecurityUserDetails;
import com.musicfever.music_fever.security.jwt.JwtRequestFilter;
import com.musicfever.music_fever.security.jwt.UnauthorizedHandlerJwt;

import jakarta.servlet.DispatcherType;

@Configuration
public class SecurityConfig {
    private final JwtRequestFilter jwtRequestFilter;
    private final UnauthorizedHandlerJwt unauthorizedHandlerJwt;
    private final SecurityUserDetails securityUserDetails;

    @Value("${spring.profiles.active:default}")
    private String activeProfile;

    public SecurityConfig(JwtRequestFilter jwtRequestFilter, UnauthorizedHandlerJwt unauthorizedHandlerJwt, 
        SecurityUserDetails securityUserDetails){
        this.jwtRequestFilter = jwtRequestFilter;
        this.unauthorizedHandlerJwt = unauthorizedHandlerJwt;
        this.securityUserDetails = securityUserDetails;
    }

    @Bean
    public PasswordEncoder passwordEncoder(){
        return new BCryptPasswordEncoder(); //actualmente es el codificador más seguro
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(){
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider(this.securityUserDetails);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }
    
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }
    
    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> {
                auth.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
            })

            .authenticationProvider(authenticationProvider())

            .cors(Customizer.withDefaults())

            .csrf(csrf -> csrf
                .csrfTokenRepository(csrfTokenRepository())
            )

            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .exceptionHandling(handling -> handling
                .authenticationEntryPoint(unauthorizedHandlerJwt)
            )

            .authorizeHttpRequests(auth -> {
                if ("dev".equals(activeProfile)) {
                    auth.requestMatchers("/h2-console/**").permitAll();
                }

                if ("docker".equals(activeProfile)) {
                    auth.requestMatchers(
                        HttpMethod.GET,
                        "/",
                        "/index.html",
                        "/*.js",
                        "/*.css",
                        "/*.ico",
                        "/*.png",
                        "/*.jpg",
                        "/*.jpeg",
                        "/*.webp",
                        "/*.svg",
                        "/icons/**",
                        "/media/**",
                        "/home",
                        "/info",
                        "/search",
                        "/profile",
                        "/admin-portal",
                        "/artist/*",
                        "/album/*",
                        "/player",
                        "/create-playlist",
                        "/modify/*",
                        "/rooms",
                        "/rooms/*",
                        "/stats",
                        "/faq",
                        "/privacy",
                        "/terms",
                        "/login",
                        "/register",
                        "/error"
                    ).permitAll();
                }

                auth.requestMatchers("/api/v1/tracks/").permitAll()
                .requestMatchers(
                    "/swagger-ui/**",
                    "/v3/api-docs/**",
                    "/v3/api-docs",
                    "/swagger-ui.html"
                ).permitAll()
                .requestMatchers(
                    "/api/v1/auth/login",
                    "/api/v1/auth/register",
                    "/api/v1/search",
                    "/api/v1/search/**",
                    "/api/v1/artists/**",
                    "/api/v1/albums/**",
                    "/api/v1/playlists/global",
                    "/api/v1/rooms/join",
                    "/api/v1/rooms/leave-room",
                    "/api/v1/rooms/*/queue",
                    "/api/v1/rooms/*/add-as-participant",
                    "/api/v1/faqs",
                    "/api/v1/inbox"
                ).permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/auth/csrf").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/rooms/active/code", "/api/v1/rooms/*").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/auth/me").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/rooms/*/playing").permitAll()
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/v1/auth/refresh",
                    "/api/v1/auth/logout"
                ).permitAll()
                .anyRequest().authenticated();
            })

            .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())
            .addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
            List.of("http://localhost:4200")
        );

        configuration.setAllowedMethods(
            List.of("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS")
        );

        configuration.setAllowedHeaders(
            List.of("*")
        );

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    @Bean
    public CookieCsrfTokenRepository csrfTokenRepository() {
        CookieCsrfTokenRepository repository = new CookieCsrfTokenRepository();
        repository.setCookieName("__Host-XSRF-TOKEN");

        repository.setCookieCustomizer(cookie -> cookie
            .httpOnly(true)
            .secure(true)
            .sameSite("None")
            .path("/")
        );

        return repository;
    }
}

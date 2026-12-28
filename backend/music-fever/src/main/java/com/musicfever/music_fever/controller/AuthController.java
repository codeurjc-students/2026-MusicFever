package com.musicfever.music_fever.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.CacheControl;
import org.springframework.security.web.csrf.CsrfToken;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;

import jakarta.servlet.http.HttpServletResponse;

import com.musicfever.music_fever.dto.user.ActiveUserDTO;
import com.musicfever.music_fever.exception.UserAlreadyExistsException;
import com.musicfever.music_fever.exception.UserNotFoundException;
import com.musicfever.music_fever.security.jwt.AuthResponse;
import com.musicfever.music_fever.security.jwt.LoginRequest;
import com.musicfever.music_fever.security.jwt.UserLoginService;
import com.musicfever.music_fever.service.UserService;

import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@Tag(name = "Authentication", description = "Endpoints for managing authorization")
@RequestMapping("api/v1/auth")
public class AuthController {
    private final UserLoginService userLoginService;
    private final UserService userService;

    public AuthController(UserLoginService userLoginService, UserService userService) {
        this.userLoginService = userLoginService;
        this.userService = userService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request, HttpServletResponse response) {
        String errorMessage = this.getInvalidCredentialsMessage(request);

        try {
            request = this.userService.resolveLoginIdentifier(request);
            return userLoginService.login(response, request);
        } catch (UserNotFoundException | BadCredentialsException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new AuthResponse(AuthResponse.Status.FAILURE, errorMessage));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<ActiveUserDTO> getActiveUser(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) {
            return ResponseEntity.noContent().build();
        }

        String username = auth.getName();

        try {
            ActiveUserDTO dto = this.userService.getActiveUserDTOByUsername(username);
            return ResponseEntity.ok(dto);
        } catch (UserNotFoundException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody LoginRequest request, HttpServletResponse response) {
        try {
            this.userService.registerUser(request);
            return userLoginService.login(response, request);
        } catch (UserAlreadyExistsException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new AuthResponse(AuthResponse.Status.FAILURE, e.getMessage()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletResponse response) {
        this.userLoginService.logout(response);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/csrf")
    public ResponseEntity<CsrfToken> getCsrfToken(CsrfToken csrfToken) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(csrfToken);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@CookieValue(name = "RefreshToken", required = false) String refreshToken,
            HttpServletResponse response) {
        return userLoginService.refresh(response, refreshToken);
    }

    private String getInvalidCredentialsMessage(LoginRequest request) {
        if (request.getUsername() != null && !request.getUsername().isBlank()) {
            return "Invalid username or password";
        }

        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            return "Invalid email or password";
        }

        return "Invalid username, email or password";
    }
}

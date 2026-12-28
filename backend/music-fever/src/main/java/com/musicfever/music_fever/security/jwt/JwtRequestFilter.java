package com.musicfever.music_fever.security.jwt;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtRequestFilter extends OncePerRequestFilter {
	private static final Logger log = LoggerFactory.getLogger(JwtRequestFilter.class);
	private final UserDetailsService userDetailsService;
	private final JwtTokenProvider jwtTokenProvider;

	public JwtRequestFilter(UserDetailsService userDetailsService, JwtTokenProvider jwtTokenProvider) {
		this.userDetailsService = userDetailsService;
		this.jwtTokenProvider = jwtTokenProvider;
	}

	@Override
	protected boolean shouldNotFilter(HttpServletRequest request) {
		String path = request.getServletPath();

		return path.equals("/api/v1/auth/login")
			|| path.equals("/api/v1/auth/register")
			|| path.equals("/api/v1/auth/csrf")
			|| path.equals("/api/v1/search")
			|| path.startsWith("/api/v1/artists/")
			|| path.startsWith("/api/v1/albums/")
			|| path.equals("/api/v1/playlists/global")
			|| path.equals("/api/v1/playlists/rooms/join")
			|| path.equals("/api/v1/inbox")
			|| path.equals("/api/v1/auth/refresh");
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) 
		throws ServletException, IOException {
		try {
			var claims = jwtTokenProvider.validateToken(request, true);

			if (claims != null) {
				var userDetails = userDetailsService.loadUserByUsername(claims.getSubject());

				UsernamePasswordAuthenticationToken authentication =
					new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());

				authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
				SecurityContextHolder.getContext().setAuthentication(authentication);
			}

		} catch (Exception ex) {
			SecurityContextHolder.clearContext();
			log.debug("JWT authentication failed");
		}

		filterChain.doFilter(request, response);
	}
}

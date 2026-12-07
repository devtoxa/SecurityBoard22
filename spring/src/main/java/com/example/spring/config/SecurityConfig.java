package com.example.spring.config;

import com.example.spring.filter.JwtFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;

import java.util.List;

@Configuration          // 스프링 설정 클래스임을 선언
@EnableWebSecurity      // Spring Security 웹 보안 활성화
@RequiredArgsConstructor // final 필드를 생성자로 주입 (Lombok)
public class SecurityConfig {

    private final JwtFilter jwtFilter; // 요청마다 JWT를 검증하는 커스텀 필터

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(); // 비밀번호 암호화 도구
    }

    // JwtFilter가 서블릿 필터로 중복 등록되지 않도록 (시큐리티 체인에서만 동작)
    @Bean
    public FilterRegistrationBean<JwtFilter> jwtFilterRegistration(JwtFilter filter) {
        FilterRegistrationBean<JwtFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // CSRF 보호 비활성화: 쿠키/세션을 쓰지 않고 Bearer 토큰으로 인증하므로 불필요
                .csrf(csrf -> csrf.disable())
                // CORS 설정: Next.js 개발 서버(localhost:3000)의 요청만 허용
                .cors(cors -> cors.configurationSource(request -> {
                    CorsConfiguration config = new CorsConfiguration();
                    config.setAllowedOrigins(List.of("http://localhost:3000")); // 허용할 프론트엔드 주소
                    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")); // 허용할 HTTP 메서드
                    config.setAllowedHeaders(List.of("*")); // 모든 요청 헤더 허용 (Authorization 포함)
                    return config;
                }))
                // 세션을 생성하지 않음: 매 요청의 Bearer 토큰으로만 인증 (STATELESS)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // 폼 로그인 비활성화: 기본 로그인 페이지/처리기를 사용하지 않음
                .formLogin(form -> form.disable())
                // HTTP Basic 인증 비활성화: 브라우저 기본 인증 팝업을 사용하지 않음
                .httpBasic(basic -> basic.disable())
                // 인증 실패 처리: 401 Unauthorized 응답을 반환
                .exceptionHandling(ex -> ex.authenticationEntryPoint(
                        (request, response, authException) -> response.sendError(401)))
                // 요청별 접근 권한 설정
                .authorizeHttpRequests(auth -> auth
                        // 회원가입·로그인·에러 경로는 인증 없이 허용
                        .requestMatchers("/api/signup", "/api/login", "/error").permitAll()
                        // 그 외 모든 요청은 인증 필요
                        .anyRequest().authenticated())
                // JWT 필터를 UsernamePasswordAuthenticationFilter 앞에 배치
                // → 컨트롤러 도달 전에 토큰을 검증해 SecurityContext에 인증 정보 저장
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build(); // 설정을 반영한 SecurityFilterChain 생성
    }
}

# 아키텍처

## 개요

SecurityBoard는 **Next.js(화면)** 와 **Spring Boot(API)** 를 분리한 구조이다.
브라우저는 Next.js 화면에서 **Spring API를 직접 호출**하며, 인증은 **JWT Bearer 토큰**을 `Authorization` 헤더로 전달한다. 쿠키와 세션은 사용하지 않는다.

- 구조 이미지: `diagrams/architecture.png`
- 폴더 이미지: `diagrams/folder-structure.png`

## 구성 요소

| 계층 | 기술 | 역할 |
|---|---|---|
| 화면 | Next.js 16.5.0 (App Router), React 19, TypeScript, Tailwind CSS v4 | 화면 렌더링, 토큰 보관(localStorage), API 호출 |
| API | Spring Boot 4.2.0, Java 25, Spring Security, JPA | 인증, 비즈니스 로직, 데이터 접근 |
| DB | MySQL | 회원·게시판 데이터 저장 |

## 요청 흐름

```text
브라우저 (Next.js 화면)
   │  0. POST /api/signup  { username, password }  (최초 1회)
   │  1. POST /api/login   { username, password }
   ▼
Spring API
   │  2. JWT Access 토큰 문자열 반환 (1시간)
   ▼
브라우저
   │  3. localStorage에 토큰 저장
   │  4. GET /api/hello  Authorization: Bearer <token>
   ▼
Spring API
   │  5. JwtFilter가 토큰 검증 → SecurityContext 인증
   ▼
응답
```

## 디렉터리

```text
next/
├─ app/
│  ├─ layout.tsx       # 공통 레이아웃
│  ├─ page.tsx         # 홈 · 보호 API 테스트
│  ├─ login/page.tsx   # 로그인
│  └─ signup/page.tsx  # 회원가입
└─ lib/api.ts          # 토큰 저장 + Bearer 헤더

spring/src/main/java/com/example/spring/
├─ config/SecurityConfig.java   # STATELESS · CORS · 필터 체인
├─ controller/MainController.java
├─ filter/JwtFilter.java
├─ model/Member.java
├─ repository/MemberRepository.java
├─ service/CustomUserDetailsService.java
└─ util/JwtUtil.java
```

> 패키지명 오타(`repsitory`)는 2026-12-07에 `repository`로 정리했다.

## 설정

`spring/src/main/resources/application.properties`에서 다음 항목을 관리한다.
값(비밀번호·시크릿)은 문서에 기록하지 않는다.

| 키 | 용도 |
|---|---|
| `spring.datasource.*` | MySQL 접속 정보 (`security_board` DB) |
| `spring.jpa.hibernate.ddl-auto` | 스키마 자동 갱신 (`update`) |
| `jwt.secret` | JWT 서명 키 (32바이트 이상) |
| `jwt.expiration` | 토큰 만료 값 — 현재 코드에서 미사용 (아래 참고) |

> 현재 토큰 만료는 `JwtUtil.createToken()`에 **1시간으로 하드코딩**되어 있다.
> `jwt.expiration` 프로퍼티는 선언만 되어 있어 실제로 읽히지 않는다. 설정값을 쓰도록 정리 필요.

## 현재 구현 상태

| 기능 | 상태 |
|---|---|
| 회원가입 | 완료 (`POST /api/signup`) |
| 로그인 · JWT 발급 | 완료 (`POST /api/login`) |
| Bearer 인증 | 완료 (`JwtFilter`) |
| 보호 API | 완료 (`GET /api/hello`) |
| 게시판 도메인 | 미구현 |
| Refresh 토큰 | 미구현 (Access 단일) |
| 에러 응답 표준화 | 미구현 (실패 시 `RuntimeException` → 500) |

## 관련 문서

- 인증 상세: `auth-bearer.md`
- 문서 규칙·결정 기록: `AGENTS.md`

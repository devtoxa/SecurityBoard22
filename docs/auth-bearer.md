# Bearer 인증

## 개요

- **JWT Access 단일 토큰** 방식 (Refresh 토큰 없음)
- 토큰은 브라우저 `localStorage`에 저장
- 모든 보호 API 요청에 `Authorization: Bearer <token>` 헤더를 붙인다
- 쿠키·세션을 사용하지 않는다 (`SessionCreationPolicy.STATELESS`)

## 토큰 사양

| 항목 | 값 |
|---|---|
| 형식 | JWT (HS256) |
| subject | 사용자 아이디(`username`) |
| 유효기간 | 1시간 (`JwtUtil.createToken()`에 하드코딩) |
| 서명 키 | `jwt.secret` (환경별 설정, 코드에 기록하지 않음) |

> `application.properties`의 `jwt.expiration`은 선언만 되어 있고 현재 코드에서 사용하지 않는다.
> 만료 시간을 설정값으로 옮기는 정리가 필요하다.

## 인증 흐름

```text
1. 회원가입   POST /api/signup
2. 로그인     POST /api/login  → 토큰 문자열 반환
3. 저장       localStorage["sb_access_token"]
4. API 호출   Authorization: Bearer <token>
5. 검증       JwtFilter → SecurityContext 인증
6. 만료/위조  401 → 다시 로그인
```

## API와 접근 권한

| 메서드 | 경로 | 인증 |
|---|---|---|
| POST | `/api/signup` | 공개 |
| POST | `/api/login` | 공개 |
| GET | `/api/hello` | **필요** |
| 그 외 | `/api/**` | **필요** |

요청 본문은 `{ "username": "...", "password": "..." }` 이다.
`/api/login` 응답은 JSON이 아닌 **토큰 문자열 그대로**이며, 프론트는 `response.text()`로 읽는다.

## 필터 동작

- `JwtFilter`는 `Authorization` 헤더가 `Bearer `로 시작할 때만 토큰을 검사한다.
- 유효하면 `CustomUserDetailsService`로 DB 사용자를 조회해 `SecurityContext`에 인증 정보를 저장한다.
- 서명 오류·만료·없는 사용자 등 예외는 무시하고 다음 필터로 넘긴다. 이때 미인증 상태이므로 보호 API는 **401**이 된다.
- `SecurityConfig`의 `FilterRegistrationBean`으로 서블릿 필터 중복 등록을 막고, 시큐리티 체인에서만 동작하게 한다.

## Spring 설정

`SecurityConfig`에서 다음을 적용한다.

- `csrf.disable()` — 토큰 헤더 방식이므로 CSRF 대상 아님
- `sessionCreationPolicy(STATELESS)` — 세션 미사용
- `formLogin`, `httpBasic` 비활성화
- `JwtFilter`를 `UsernamePasswordAuthenticationFilter` 앞에 등록
- 공개 경로: `/api/signup`, `/api/login`, `/error`
- 인증 실패 시 **401** 반환
- CORS 허용 Origin: `http://localhost:3000`

## 프론트엔드

`next/lib/api.ts`

| 함수 | 역할 |
|---|---|
| `getToken()` | localStorage에서 토큰 조회 |
| `setToken(token)` | 로그인 후 토큰 저장 |
| `clearToken()` | 로그아웃 시 삭제 |
| `apiFetch(path, init)` | Bearer 헤더 자동 첨부 후 요청 |

## 보안 주의

> 현재 방식은 **단순 구현**이며, 운영 환경에는 그대로 사용하지 않는 것을 권장한다.

| 위험 | 내용 | 개선 |
|---|---|---|
| XSS | localStorage 토큰은 스크립트로 탈취 가능 | HttpOnly 쿠키 또는 메모리 저장 |
| 토큰 만료 | 1시간 후 재로그인 필요 | Refresh 토큰 도입 |
| 탈취 대응 | 즉시 무효화 수단 없음 | 블랙리스트/회전 |
| 전송 구간 | 개발은 HTTP | 운영 HTTPS 필수 |
| CORS | `localhost:3000`만 허용 | 운영 도메인으로 제한 |

## 알려진 제약

| 항목 | 현재 동작 | 개선 방향 |
|---|---|---|
| 로그인·회원가입 실패 | `RuntimeException` → **500** | 400/401 + JSON 에러 응답 |
| 로그아웃 | localStorage 토큰 삭제만 | 서버 측 무효화(블랙리스트/회전) |
| 토큰 만료 설정 | `JwtUtil`에 1시간 하드코딩 | `jwt.expiration` 프로퍼티 사용 |
| 사용자 정보 조회 | 토큰의 `sub`로 DB를 매 요청 조회 | 캐시 또는 클레임 확장 |

## 테스트

```bash
# Spring
cd spring
./gradlew bootRun

# Next
cd next
npm run dev
```

1. `http://localhost:3000/signup` 에서 가입
2. `/login` 에서 로그인
3. 홈에서 **보호 API 호출** → `안녕하세요, <아이디>님!`
4. 로그아웃 후 다시 호출 → `401`

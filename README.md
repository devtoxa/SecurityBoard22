# SecurityBoard

Next.js(화면) + Spring Boot(API) + MySQL로 구성한 게시판 프로젝트입니다.
인증은 **JWT Bearer 토큰**을 `Authorization` 헤더로 전달하는 단순 구조입니다.

## 기술 스택

| 구분 | 기술 |
|---|---|
| Frontend | Next.js 16.5.0 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| Backend | Spring Boot 4.2.0, Java 25, Spring Security, JPA |
| Database | MySQL |

## 구조

```text
SecurityBoard/
├─ next/     # 화면, 로그인/회원가입, Bearer API 호출
├─ spring/   # JWT 인증, 회원 API, JPA
└─ docs/     # 설계 문서와 다이어그램
```

## 실행

```bash
# 1) MySQL에 security_board 데이터베이스 생성
# 2) Spring — application.properties 의 datasource / jwt.secret 을 환경에 맞게 설정
cd spring
./gradlew bootRun

# 3) Next
cd next
npm install
npm run dev
```

접속: `http://localhost:3000`

## 인증 흐름

```text
회원가입 → 로그인 → JWT 발급 → localStorage 저장
→ API 요청 시 Authorization: Bearer <token>
```

- 공개 API: `POST /api/signup`, `POST /api/login`
- 보호 API: `GET /api/hello` 외 `/api/**`
- 토큰 유효기간: 1시간 (현재 코드에 하드코딩)

## 문서

| 문서 | 내용 |
|---|---|
| [docs/architecture.md](docs/architecture.md) | 전체 구조와 기술 스택 |
| [docs/auth-bearer.md](docs/auth-bearer.md) | Bearer 인증 흐름과 보안 주의 |
| [docs/AGENTS.md](docs/AGENTS.md) | 문서 규칙과 확정 사항 |
| `docs/diagrams/` | 구조·테크 스택·폴더 트리 이미지 |

## 현재 상태

- 회원가입 / 로그인 / 보호 API 호출 동작
- 게시판 도메인(목록·상세·작성) 미구현
- Refresh 토큰 미구현 (Access 단일, 1시간)

> 운영 환경에서는 localStorage 대신 HttpOnly 쿠키 또는 메모리 저장을 권장합니다.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, clearToken, getToken } from "@/lib/api";

function decodeUsername(token: string): string | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const json = JSON.parse(atob(padded)) as { sub?: string };
    return json.sub ?? null;
  } catch {
    return null;
  }
}

export default function Home() {
  const [token, setTokenState] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTokenState(getToken());
  }, []);

  const username = token ? decodeUsername(token) : null;

  async function callHello() {
    setLoading(true);
    setMessage("호출 중...");
    try {
      const response = await apiFetch("/api/hello");
      setMessage(
        response.ok
          ? await response.text()
          : `인증 실패 (HTTP ${response.status})`,
      );
    } catch {
      setMessage("서버에 연결할 수 없습니다.");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearToken();
    setTokenState(null);
    setMessage("");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-6">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold tracking-widest text-zinc-400">
          SECURITY BOARD
        </p>
        <h1 className="mt-2 text-3xl font-bold text-zinc-900">
          Bearer 인증 테스트
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          쿠키 없이 Authorization 헤더로 JWT를 전달합니다.
        </p>

        <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          {token ? (
            <>
              <p className="text-sm text-zinc-500">로그인 상태</p>
              <p className="mt-1 text-lg font-semibold text-zinc-900">
                {username ?? "사용자"}님
              </p>
            </>
          ) : (
            <p className="text-sm text-zinc-500">
              로그인되지 않았습니다. 로그인 후 보호된 API를 호출해 보세요.
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {token ? (
            <>
              <button
                onClick={callHello}
                disabled={loading}
                className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:opacity-50"
              >
                {loading ? "호출 중..." : "보호 API 호출"}
              </button>
              <button
                onClick={logout}
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700"
              >
                로그인
              </Link>
              <Link
                href="/signup"
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                회원가입
              </Link>
            </>
          )}
        </div>

        {message && (
          <p className="mt-6 rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}

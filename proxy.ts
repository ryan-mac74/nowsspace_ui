import { NextRequest, NextResponse } from "next/server";

function originOf(url: string | undefined): string {
    try {
        return url ? new URL(url).origin : "";
    } catch {
        return "";
    }
}

const API_ORIGINS = [
    originOf(process.env.NEXT_PUBLIC_SDK_URL),
    originOf(process.env.NEXT_PUBLIC_WS_URL),
].filter(Boolean).join(" ");

// Build the Content Security Policy for one request
function buildCsp(nonce: string): string {
    const isDev = process.env.NODE_ENV === "development";

    return [
        "default-src 'self'",
        `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https:",
        "font-src 'self' data:",
        `connect-src 'self' ${API_ORIGINS} ws: wss: https:`,
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
    ].join("; ");
}

export function proxy(request: NextRequest) {
    // Fresh, unpredictable nonce for every page request
    const nonce = btoa(crypto.randomUUID());
    const csp = buildCsp(nonce);

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", csp);

    const response = NextResponse.next({
        request: { headers: requestHeaders },
    });
    response.headers.set("Content-Security-Policy", csp);

    return response;
}

export const config = {
    matcher: [
        // Pages only: skip static assets and link prefetches (they don't need a CSP)
        {
            source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff2?|txt|xml|json|webmanifest)$).*)",
            missing: [
                { type: "header", key: "next-router-prefetch" },
                { type: "header", key: "purpose", value: "prefetch" },
            ],
        },
    ],
};

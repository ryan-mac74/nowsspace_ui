import { SDK_URL, REFRESH_LOCK } from "../core/config";

const REFRESH_URL = `${SDK_URL}/auth/refresh`;

type RefreshResult = "refreshed" | "expired" | "error";

// Shared in-flight refresh for parallel 401s in this tab
let refreshInFlight: Promise<RefreshResult> | null = null;

// Make a single /auth/refresh call
async function requestRefresh(): Promise<RefreshResult> {
    try {
        const res = await fetch(REFRESH_URL, {
            method: "POST",
            credentials: "include",
        });
        if (res.ok) {
            return "refreshed";
        }

        // 401 => session is gone (expired, revoked, or reuse detected)
        return (res.status === 401) ? "expired" : "error";
    } catch {
        return "error";
    }
}

// Exchange the HttpOnly refresh cookie for a fresh access cookie
// Serialized across tabs so 2 tabs never present the same refresh token,
// else it would be treated as token theft
export function refreshSession(): Promise<RefreshResult> {
    if (!refreshInFlight) {
        const locks = (typeof navigator !== "undefined") ? navigator.locks : undefined;

        const run = async (): Promise<RefreshResult> =>
            locks
                ? await locks.request(REFRESH_LOCK, requestRefresh)
                : requestRefresh();

        refreshInFlight = run().finally(() => {
            refreshInFlight = null;
        });
    }

    return refreshInFlight;
}

// Fetch wrapper that automatically refreshes the session on 401s, 
// and surfaces the original 401 to the caller if refresh fails or expires
export async function authFetch(
    url: string,
    options: RequestInit = {}
) {
    const config: RequestInit = {
        ...options,
        credentials: "include",
    };

    const res = await fetch(url, config);

    if ((res.status !== 401) || (url === REFRESH_URL)) {
        return res;
    }

    const result = await refreshSession();
    if (result === "error") {
        return res;
    }

    // Notify all instances of this hook that the session is over
    if ((result === "expired") && (typeof window !== "undefined")) {
        window.dispatchEvent(new Event("auth-expired"));
    }

    return fetch(url, config);
}

export function getAuthUrl(provider: string): string {
    const url = new URL(`${SDK_URL}/auth/${provider}`);
    return url.toString();
};

/**
 * AuthService tests
 *
 * Key invariants:
 * - JWTs are stored ONLY in SecureStore (never AsyncStorage)
 * - Raw Supabase error strings are NEVER surfaced to users
 * - restoreSession clears corrupted tokens and returns null
 */

jest.mock("expo-secure-store", () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock("@/api/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      setSession: jest.fn(),
      signOut: jest.fn(),
    },
  },
}));

import type { Session } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

import { supabase } from "@/api/client";

import {
  getFriendlyAuthError,
  login,
  logout,
  register,
  restoreSession,
  storeJwt,
} from "./AuthService";

const mockSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;
const mockAuth = supabase.auth as jest.Mocked<typeof supabase.auth>;

const MOCK_SESSION = {
  access_token: "access-abc",
  refresh_token: "refresh-xyz",
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: { id: "user-1", email: "test@example.com" },
} as unknown as Session;

beforeEach(() => {
  jest.clearAllMocks();
});

// ── getFriendlyAuthError ───────────────────────────────────────────────────────

describe("getFriendlyAuthError", () => {
  it("maps known Supabase errors to friendly copy", () => {
    expect(getFriendlyAuthError("Invalid login credentials")).toContain(
      "doesn't look right",
    );
    expect(getFriendlyAuthError("Email not confirmed")).toContain(
      "verify your email",
    );
    expect(getFriendlyAuthError("User already registered")).toContain(
      "already exists",
    );
    expect(
      getFriendlyAuthError("Password should be at least 6 characters"),
    ).toContain("8 characters");
  });

  it("returns a generic fallback for unknown errors", () => {
    const msg = getFriendlyAuthError("some unknown supabase error");
    expect(msg).toContain("Something went wrong");
    // Must NOT expose the raw supabase string
    expect(msg).not.toContain("supabase");
    expect(msg).not.toContain("unknown supabase error");
  });

  it("returns a generic fallback for empty string", () => {
    expect(getFriendlyAuthError("")).toContain("Something went wrong");
  });
});

// ── storeJwt ──────────────────────────────────────────────────────────────────

describe("storeJwt", () => {
  it("stores tokens in SecureStore with correct keys", async () => {
    mockSecureStore.setItemAsync.mockResolvedValue(undefined);

    await storeJwt("access-abc", "refresh-xyz");

    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
      "lunaby_access_token",
      "access-abc",
    );
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
      "lunaby_refresh_token",
      "refresh-xyz",
    );
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledTimes(2);
  });
});

// ── login ─────────────────────────────────────────────────────────────────────

describe("login", () => {
  it("returns session and stores JWT on success", async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { session: MOCK_SESSION, user: MOCK_SESSION.user },
      error: null,
    } as never);
    mockSecureStore.setItemAsync.mockResolvedValue(undefined);

    const session = await login("test@example.com", "password123");

    expect(session).toBe(MOCK_SESSION);
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
      "lunaby_access_token",
      MOCK_SESSION.access_token,
    );
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
      "lunaby_refresh_token",
      MOCK_SESSION.refresh_token,
    );
  });

  it("throws a friendly error when Supabase returns an error", async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { session: null, user: null },
      error: { message: "Invalid login credentials" },
    } as never);

    await expect(login("bad@example.com", "wrong")).rejects.toThrow(
      "doesn't look right",
    );
  });

  it("throws a friendly error when session is null despite no error", async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { session: null, user: null },
      error: null,
    } as never);

    await expect(login("test@example.com", "password123")).rejects.toThrow(
      "Something went wrong",
    );
  });

  it("does NOT store JWT when login fails", async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { session: null, user: null },
      error: { message: "Invalid login credentials" },
    } as never);

    await expect(login("bad@example.com", "wrong")).rejects.toThrow();
    expect(mockSecureStore.setItemAsync).not.toHaveBeenCalled();
  });
});

// ── register ──────────────────────────────────────────────────────────────────

describe("register", () => {
  it("calls signUp without storing JWT (pending email verification)", async () => {
    mockAuth.signUp.mockResolvedValue({
      data: { user: { id: "new-user" }, session: null },
      error: null,
    } as never);

    await register("new@example.com", "password123");

    expect(mockAuth.signUp).toHaveBeenCalledWith({
      email: "new@example.com",
      password: "password123",
    });
    // JWT must NOT be stored until email is verified
    expect(mockSecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it("throws a friendly error when Supabase returns an error", async () => {
    mockAuth.signUp.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "User already registered" },
    } as never);

    await expect(
      register("existing@example.com", "password123"),
    ).rejects.toThrow("already exists");
  });
});

// ── restoreSession ────────────────────────────────────────────────────────────

describe("restoreSession", () => {
  it("returns null when no tokens are stored", async () => {
    mockSecureStore.getItemAsync.mockResolvedValue(null);

    const session = await restoreSession();

    expect(session).toBeNull();
    expect(mockAuth.setSession).not.toHaveBeenCalled();
  });

  it("returns null when only access token is stored (no refresh token)", async () => {
    mockSecureStore.getItemAsync.mockImplementation((key) =>
      Promise.resolve(key === "lunaby_access_token" ? "access-abc" : null),
    );

    const session = await restoreSession();

    expect(session).toBeNull();
    expect(mockAuth.setSession).not.toHaveBeenCalled();
  });

  it("returns session when both tokens are valid", async () => {
    mockSecureStore.getItemAsync.mockImplementation((key) =>
      Promise.resolve(
        key === "lunaby_access_token"
          ? MOCK_SESSION.access_token
          : MOCK_SESSION.refresh_token,
      ),
    );
    mockAuth.setSession.mockResolvedValue({
      data: { session: MOCK_SESSION, user: MOCK_SESSION.user },
      error: null,
    } as never);

    const session = await restoreSession();

    expect(session).toBe(MOCK_SESSION);
    expect(mockAuth.setSession).toHaveBeenCalledWith({
      access_token: MOCK_SESSION.access_token,
      refresh_token: MOCK_SESSION.refresh_token,
    });
  });

  it("clears stored tokens and returns null when session is invalid/expired", async () => {
    mockSecureStore.getItemAsync.mockImplementation((key) =>
      Promise.resolve(
        key === "lunaby_access_token" ? "stale-access" : "stale-refresh",
      ),
    );
    mockSecureStore.deleteItemAsync.mockResolvedValue(undefined);
    mockAuth.setSession.mockResolvedValue({
      data: { session: null, user: null },
      error: { message: "JWT expired" },
    } as never);

    const session = await restoreSession();

    expect(session).toBeNull();
    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "lunaby_access_token",
    );
    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "lunaby_refresh_token",
    );
  });
});

// ── logout ────────────────────────────────────────────────────────────────────

describe("logout", () => {
  it("clears SecureStore tokens and calls supabase.auth.signOut", async () => {
    mockSecureStore.deleteItemAsync.mockResolvedValue(undefined);
    mockAuth.signOut.mockResolvedValue({ error: null } as never);

    await logout();

    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "lunaby_access_token",
    );
    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "lunaby_refresh_token",
    );
    expect(mockAuth.signOut).toHaveBeenCalledTimes(1);
  });
});

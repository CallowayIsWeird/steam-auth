import { buildRedirectUrl, verifyAssertion, cleanupNonces } from "./openid.js";
import { fetchProfile } from "./profile.js";
import type { SteamAuthOptions, SteamProfile } from "./types.js";

export class SteamAuth {
  private readonly realm: string;
  private readonly returnUrl: string;
  private readonly fetchFn: typeof globalThis.fetch;
  private readonly nonceStore: Map<string, number> = new Map();
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor(options: SteamAuthOptions) {
    this.realm = options.realm;
    this.returnUrl = options.returnUrl;
    this.fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);

    // Clean up expired nonces every minute (nonces older than 5 minutes)
    this.cleanupInterval = setInterval(
      () => cleanupNonces(this.nonceStore, 5 * 60 * 1000),
      60 * 1000,
    );

    // Don't keep the process alive just for cleanup
    if (typeof this.cleanupInterval === 'object' && 'unref' in this.cleanupInterval) {
      (this.cleanupInterval as any).unref();
    }
  }

  /** Get the URL to redirect the user to for Steam login. */
  getRedirectUrl(): string {
    return buildRedirectUrl(this.realm, this.returnUrl);
  }

  /**
   * Verify a Steam OpenID callback. Returns the SteamID64 on success.
   * Accepts either a plain object or URLSearchParams for framework compatibility.
   */
  async verify(query: Record<string, string> | URLSearchParams): Promise<string> {
    const params =
      query instanceof URLSearchParams
        ? Object.fromEntries((query as any).entries())
        : query;
    return verifyAssertion(params, this.returnUrl, this.fetchFn, this.nonceStore);
  }

  /** Fetch the public Steam profile for a given SteamID64. */
  async getProfile(steamId: string): Promise<SteamProfile> {
    return fetchProfile(steamId, this.fetchFn);
  }

  /** Stop the nonce cleanup interval and clear stored nonces. */
  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.nonceStore.clear();
  }
}

// Re-export everything
export type { SteamAuthOptions, SteamProfile } from "./types.js";
export {
  SteamAuthError,
  VerificationError,
  ReturnUrlMismatchError,
  InvalidClaimedIdError,
  InvalidEndpointError,
  ReplayAttackError,
  SteamUnavailableError,
  ProfileFetchError,
} from "./errors.js";

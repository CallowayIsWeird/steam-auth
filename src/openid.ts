import {
  VerificationError,
  ReturnUrlMismatchError,
  InvalidEndpointError,
  InvalidClaimedIdError,
  ReplayAttackError,
  SteamUnavailableError,
} from "./errors.js";

const STEAM_OPENID_URL = "https://steamcommunity.com/openid/login";
const STEAM_CLAIMED_ID_REGEX =
  /^https:\/\/steamcommunity\.com\/openid\/id\/(\d+)$/;

/**
 * Build the Steam OpenID redirect URL with all required parameters.
 */
export function buildRedirectUrl(realm: string, returnUrl: string): string {
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": returnUrl,
    "openid.realm": realm,
    "openid.identity":
      "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id":
      "http://specs.openid.net/auth/2.0/identifier_select",
  });

  return `${STEAM_OPENID_URL}?${params.toString()}`;
}

/**
 * Verify a Steam OpenID assertion. Returns the SteamID64 on success.
 *
 * Performs 6 security checks:
 * 1. Mode is id_res
 * 2. return_to matches expected (prevents passport-steam auth bypass)
 * 3. op_endpoint is the real Steam endpoint
 * 4. claimed_id matches Steam format
 * 5. Nonce has not been replayed
 * 6. Steam confirms via check_authentication
 */
export async function verifyAssertion(
  query: Record<string, string>,
  expectedReturnUrl: string,
  fetchFn: typeof fetch,
  nonceStore: Map<string, number>,
): Promise<string> {
  // 1. Check mode
  if (query["openid.mode"] !== "id_res") {
    throw new VerificationError(
      `Expected openid.mode to be "id_res", got "${query["openid.mode"]}"`,
    );
  }

  // 2. Validate return_to matches exactly (passport-steam vulnerability fix)
  if (query["openid.return_to"] !== expectedReturnUrl) {
    throw new ReturnUrlMismatchError(
      `return_to "${query["openid.return_to"]}" does not match expected "${expectedReturnUrl}"`,
    );
  }

  // 3. Validate op_endpoint
  if (query["openid.op_endpoint"] !== STEAM_OPENID_URL) {
    throw new InvalidEndpointError(
      `op_endpoint "${query["openid.op_endpoint"]}" is not the official Steam endpoint`,
    );
  }

  // 4. Validate claimed_id format and extract SteamID
  const claimedId = query["openid.claimed_id"];
  const match = claimedId?.match(STEAM_CLAIMED_ID_REGEX);
  if (!match) {
    throw new InvalidClaimedIdError(
      `claimed_id "${claimedId}" does not match expected Steam format`,
    );
  }
  const steamId = match[1];

  // 5. Check nonce for replay attacks
  const nonce = query["openid.response_nonce"];
  if (nonceStore.has(nonce)) {
    throw new ReplayAttackError(
      `Nonce "${nonce}" has already been used`,
    );
  }
  nonceStore.set(nonce, Date.now());

  // 6. POST back to Steam for check_authentication
  const verifyParams = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    verifyParams.set(key, value);
  }
  verifyParams.set("openid.mode", "check_authentication");

  let response: Response;
  try {
    response = await fetchFn(STEAM_OPENID_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: verifyParams.toString(),
    });
  } catch {
    throw new SteamUnavailableError(
      "Failed to reach Steam OpenID endpoint",
    );
  }

  if (!response.ok) {
    throw new SteamUnavailableError(
      `Steam returned HTTP ${response.status}`,
    );
  }

  const body = await response.text();
  if (!body.includes("is_valid:true")) {
    throw new VerificationError(
      "Steam check_authentication did not return is_valid:true",
    );
  }

  return steamId;
}

/**
 * Remove expired nonces from the store.
 */
export function cleanupNonces(
  store: Map<string, number>,
  maxAgeMs: number,
): void {
  const now = Date.now();
  for (const [nonce, timestamp] of store) {
    if (now - timestamp > maxAgeMs) {
      store.delete(nonce);
    }
  }
}

export class SteamAuthError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "SteamAuthError";
    this.code = code;
  }
}

export class VerificationError extends SteamAuthError {
  constructor(message: string = "Steam verification failed") {
    super(message, "VERIFICATION_FAILED");
    this.name = "VerificationError";
  }
}

export class ReturnUrlMismatchError extends SteamAuthError {
  constructor(message: string = "The return_to URL does not match the configured returnUrl") {
    super(message, "RETURN_URL_MISMATCH");
    this.name = "ReturnUrlMismatchError";
  }
}

export class InvalidClaimedIdError extends SteamAuthError {
  constructor(message: string = "The claimed_id does not match expected Steam format") {
    super(message, "INVALID_CLAIMED_ID");
    this.name = "InvalidClaimedIdError";
  }
}

export class InvalidEndpointError extends SteamAuthError {
  constructor(message: string = "The op_endpoint is not the official Steam OpenID endpoint") {
    super(message, "INVALID_ENDPOINT");
    this.name = "InvalidEndpointError";
  }
}

export class ReplayAttackError extends SteamAuthError {
  constructor(message: string = "This nonce has already been used") {
    super(message, "REPLAY_ATTACK");
    this.name = "ReplayAttackError";
  }
}

export class SteamUnavailableError extends SteamAuthError {
  constructor(message: string = "Steam did not respond or returned a non-200 status") {
    super(message, "STEAM_UNAVAILABLE");
    this.name = "SteamUnavailableError";
  }
}

export class ProfileFetchError extends SteamAuthError {
  constructor(message: string = "Failed to fetch Steam profile") {
    super(message, "PROFILE_FETCH_FAILED");
    this.name = "ProfileFetchError";
  }
}

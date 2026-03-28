export interface SteamAuthOptions {
  realm: string;
  returnUrl: string;
  /** Optional custom fetch for testing */
  fetch?: typeof globalThis.fetch;
}

export interface SteamProfile {
  steamId: string;
  name: string;
  avatarUrl: string;
  avatarMedium: string;
  avatarFull: string;
  profileUrl: string;
  personaState: number;
}

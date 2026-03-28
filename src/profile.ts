import { ProfileFetchError } from "./errors.js";
import type { SteamProfile } from "./types.js";

const ONLINE_STATE_MAP: Record<string, number> = {
  offline: 0,
  online: 1,
  busy: 2,
  away: 3,
  snooze: 4,
  "looking to trade": 5,
  "looking to play": 6,
};

function extractCdata(xml: string, tag: string): string | null {
  const regex = new RegExp(`<${tag}><!\\[CDATA\\[(.+?)\\]\\]></${tag}>`);
  const match = xml.match(regex);
  return match ? match[1] : null;
}

/**
 * Fetch a Steam user's public profile via the XML API (no API key required).
 */
export async function fetchProfile(
  steamId: string,
  fetchFn: typeof fetch,
): Promise<SteamProfile> {
  let response: Response;
  try {
    response = await fetchFn(
      `https://steamcommunity.com/profiles/${steamId}/?xml=1`,
    );
  } catch (err) {
    throw new ProfileFetchError(
      `Failed to fetch profile for ${steamId}: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (!response.ok) {
    throw new ProfileFetchError(
      `Steam returned HTTP ${response.status} for profile ${steamId}`,
    );
  }

  let xml: string;
  try {
    xml = await response.text();
  } catch {
    throw new ProfileFetchError(
      `Failed to read profile response for ${steamId}`,
    );
  }

  const name = extractCdata(xml, "steamID");
  if (!name) {
    throw new ProfileFetchError(
      `Could not parse profile name for ${steamId}`,
    );
  }

  const avatarUrl = extractCdata(xml, "avatarIcon") ?? "";
  const avatarMedium = extractCdata(xml, "avatarMedium") ?? "";
  const avatarFull = extractCdata(xml, "avatarFull") ?? "";

  const customUrl = extractCdata(xml, "customURL");
  const profileUrl = customUrl
    ? `https://steamcommunity.com/id/${customUrl}`
    : `https://steamcommunity.com/profiles/${steamId}`;

  const onlineState = extractCdata(xml, "onlineState") ?? "offline";
  const personaState = ONLINE_STATE_MAP[onlineState.toLowerCase()] ?? 0;

  return {
    steamId,
    name,
    avatarUrl,
    avatarMedium,
    avatarFull,
    profileUrl,
    personaState,
  };
}

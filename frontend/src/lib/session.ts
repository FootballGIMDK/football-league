import { authApi } from "../api/endpoints";
import type { TokenPair } from "../api/types";
import { useAuth } from "../store/auth";

/** Save tokens and load the profile: the common end of every sign-in path. */
export async function startSession(tokens: TokenPair) {
  useAuth.getState().setTokens(tokens);
  useAuth.getState().setUser(await authApi.me());
}

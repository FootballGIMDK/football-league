import { useAuth } from "../store/auth";

describe("auth store", () => {
  beforeEach(() => useAuth.getState().logout());

  it("keeps tokens and forgets everything on logout", () => {
    useAuth.getState().setTokens({ access: "a", refresh: "r" });
    expect(useAuth.getState().access).toBe("a");
    useAuth.getState().logout();
    expect(useAuth.getState()).toMatchObject({ access: null, refresh: null, user: null });
  });

  it("persists only tokens, not the profile", () => {
    useAuth.getState().setTokens({ access: "a", refresh: "r" });
    useAuth.getState().setUser({
      id: 1, username: "u", email: "u@x.com", first_name: "", last_name: "",
      phone: "", position: "", preferred_number: null,
      captain_of: [], is_league_admin: false, is_staff: false,
    });
    const saved = JSON.parse(localStorage.getItem("league-auth") ?? "{}");
    expect(saved.state).toEqual({ access: "a", refresh: "r" });
  });
});

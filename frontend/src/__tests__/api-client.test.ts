import axios from "axios";

import { api, errorMessage } from "../api/client";
import { useAuth } from "../store/auth";

describe("API client", () => {
  beforeEach(() => useAuth.getState().logout());

  it("adds the Bearer token to requests", async () => {
    useAuth.getState().setTokens({ access: "token-1", refresh: "r" });
    let header: unknown;
    await api.get("/me/", {
      adapter: async (config) => {
        header = config.headers.Authorization;
        return { data: {}, status: 200, statusText: "OK", headers: {}, config };
      },
    });
    expect(header).toBe("Bearer token-1");
  });

  it("refreshes the access token once on 401 and repeats the request", async () => {
    useAuth.getState().setTokens({ access: "old", refresh: "refresh-1" });
    const refresh = vi.spyOn(axios, "post").mockResolvedValue({ data: { access: "new" } });
    const seen: unknown[] = [];
    const response = await api.get("/me/", {
      adapter: async (config) => {
        seen.push(config.headers.Authorization);
        if (config.headers.Authorization === "Bearer old") {
          return Promise.reject(
            new axios.AxiosError("401", "ERR", config, null, {
              data: {}, status: 401, statusText: "Unauthorized", headers: {}, config,
            }),
          );
        }
        return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
      },
    });
    expect(refresh).toHaveBeenCalledWith("/api/v1/auth/token/refresh/", { refresh: "refresh-1" });
    expect(seen).toEqual(["Bearer old", "Bearer new"]);
    expect(response.data).toEqual({ ok: true });
    expect(useAuth.getState().access).toBe("new");
    refresh.mockRestore();
  });

  it("logs out when the refresh token is rejected too", async () => {
    useAuth.getState().setTokens({ access: "old", refresh: "dead" });
    const refresh = vi.spyOn(axios, "post").mockRejectedValue(new Error("expired"));
    await expect(
      api.get("/me/", {
        adapter: async (config) =>
          Promise.reject(
            new axios.AxiosError("401", "ERR", config, null, {
              data: {}, status: 401, statusText: "Unauthorized", headers: {}, config,
            }),
          ),
      }),
    ).rejects.toThrow();
    expect(useAuth.getState().access).toBeNull();
    refresh.mockRestore();
  });

  it("turns DRF field errors into a readable message", () => {
    const error = new axios.AxiosError("400", "ERR", undefined, null, {
      data: { team: ["You have already applied to this team."] },
      status: 400, statusText: "Bad Request", headers: {}, config: { headers: new axios.AxiosHeaders() },
    });
    expect(errorMessage(error)).toBe("team: You have already applied to this team.");
  });
});

it("sends the interface language to the backend", async () => {
  const i18n = (await import("../i18n")).default;
  await i18n.changeLanguage("en");
  let language: unknown;
  await api.get("/seasons/", {
    adapter: async (config) => {
      language = config.headers["Accept-Language"];
      return { data: {}, status: 200, statusText: "OK", headers: {}, config };
    },
  });
  expect(language).toBe("en");
  await i18n.changeLanguage("uk");
});

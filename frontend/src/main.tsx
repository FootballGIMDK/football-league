import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { authApi } from "./api/endpoints";
import { App } from "./App";
import "./i18n";
import "./index.css";
import { useAuth } from "./store/auth";

// Tokens come back from localStorage; load the profile once on start.
if (useAuth.getState().access) {
  authApi
    .me()
    .then((user) => useAuth.getState().setUser(user))
    .catch(() => undefined);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

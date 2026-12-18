import "@testing-library/jest-dom/vitest";

import i18n from "./i18n";

// Tests run in Ukrainian unless a test switches the language itself.
await i18n.changeLanguage("uk");

import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { Layout } from "../components/Layout";
import i18n from "../i18n";
import en from "../locales/en.json";
import uk from "../locales/uk.json";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

afterEach(async () => {
  await i18n.changeLanguage("uk");
});

// Plural forms differ by language (Ukrainian has one/few/many), so compare the base keys.
const baseKeys = (obj: object) => [...new Set(keys(obj).map((k) => k.replace(/_(zero|one|two|few|many|other)$/, "")))].sort();

it("has the same keys in Ukrainian and English", () => {
  expect(baseKeys(en)).toEqual(baseKeys(uk));
});

it("switches the interface language with the UK/EN buttons", async () => {
  render(
    <MemoryRouter>
      <Layout />
    </MemoryRouter>,
  );
  expect(screen.getAllByRole("link", { name: "Календар" }).length).toBeGreaterThan(0);

  await act(async () => screen.getByRole("button", { name: "EN" }).click());

  expect(screen.getAllByRole("link", { name: "Fixtures" }).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");
  expect(document.documentElement.lang).toBe("en");
});

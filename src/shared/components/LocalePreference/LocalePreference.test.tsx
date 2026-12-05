import { LOCALE_STORAGE_KEY, type Locale } from "@/i18n/locales";
import { renderWithIntl } from "@/shared/testing/intl";

import { LocalePreference } from "./LocalePreference";

const replaceMock = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: replaceMock,
    prefetch: jest.fn(),
  }),
}));

function addHreflangLink(hreflang: Locale, href: string): void {
  const link = document.createElement("link");
  link.rel = "alternate";
  link.hreflang = hreflang;
  link.href = href;
  document.head.appendChild(link);
}

beforeEach(() => {
  replaceMock.mockReset();
  window.localStorage.clear();
  document.head.innerHTML = "";
  addHreflangLink("en", "https://tsyvinda.com/about");
  addHreflangLink("uk", "https://tsyvinda.com/uk/pro-mene");
});

describe("LocalePreference", () => {
  it("opens the Ukrainian version of an English page for a visitor who picked Ukrainian", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "uk");

    renderWithIntl(<LocalePreference />, { locale: "en" });

    expect(replaceMock).toHaveBeenCalledWith("/uk/pro-mene");
  });

  it("keeps a Ukrainian page in Ukrainian for a visitor who picked English", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");

    renderWithIntl(<LocalePreference />, { locale: "uk" });

    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("stays on the page when the visitor never picked a language", () => {
    renderWithIntl(<LocalePreference />, { locale: "en" });

    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("stays on the page when it has no version in the picked language", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "uk");
    document.head.innerHTML = "";

    renderWithIntl(<LocalePreference />, { locale: "en" });

    expect(replaceMock).not.toHaveBeenCalled();
  });
});

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";

import { DEFAULT_LOCALE } from "@/i18n/locales";
import { pathInLocale, readStoredLocale } from "@/shared/lib/localePreference";

/**
 * Sends a returning visitor to the language they picked before (remembered in localStorage),
 * once per page load and only to a page that exists in that language (its hreflang link).
 * Only pages of the default language move: their URLs have no language prefix, so they do not
 * say which language the visitor wants. A "/uk/…" URL names its language, so a shared or typed
 * link to it always stays in Ukrainian.
 * Crawlers have no stored choice, so every URL stays indexable in its own language.
 */
export function LocalePreference() {
  const router = useRouter();
  const currentLocale = useLocale();

  useEffect(() => {
    if (currentLocale !== DEFAULT_LOCALE) return;
    const stored = readStoredLocale();
    if (!stored || stored === DEFAULT_LOCALE) return;
    const hasVersion = document.head.querySelector(
      `link[rel="alternate"][hreflang="${stored}"]`,
    );
    if (hasVersion) router.replace(pathInLocale(stored));
    // Only on the first render of a page load; in-app navigation keeps the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

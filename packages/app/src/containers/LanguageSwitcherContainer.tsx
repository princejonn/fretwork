import { SUPPORTED_LOCALES } from "@fretwork/i18n";
import { LanguageSwitcher } from "@fretwork/ui";
import { useTranslation } from "react-i18next";

/** Binds the dumb LanguageSwitcher to i18n: the shipped locale list, the active language, and
 *  `changeLanguage`. */
export const LanguageSwitcherContainer = () => {
  const { i18n } = useTranslation();
  return (
    <LanguageSwitcher
      languages={SUPPORTED_LOCALES}
      current={i18n.resolvedLanguage ?? i18n.language}
      onChange={(code) => void i18n.changeLanguage(code)}
    />
  );
};

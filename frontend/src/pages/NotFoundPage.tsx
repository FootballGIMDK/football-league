import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="grid justify-items-start gap-4 py-16">
      <p className="font-display text-7xl font-black text-bib-deep">404</p>
      <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
      <p className="text-muted">{t("notFound.text")}</p>
      <Link to="/" className="btn">
        {t("notFound.back")}
      </Link>
    </div>
  );
}

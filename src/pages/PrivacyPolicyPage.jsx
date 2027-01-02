import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import Footer from "../components/footer/Footer";
import Header from "../components/header/Header";

// The ids are the addresses of the headings; the text lives in src/i18n/locales (es and en).
const SECTIONS = ["who", "data", "basis", "cookies", "sharing", "retention", "rights", "businesses", "minors", "links", "changes"];
const LINK = "underline! text-main-800 dark:text-main-200";

export default function PrivacyPolicyPage() {
  const { t, i18n } = useTranslation();
  const { hash } = useLocation();
  const translated = ["es", "en"].includes(i18n.language);
  const section = (id) => t(`privacy.${id}`, { returnObjects: true });
  const cookies = section("cookies");

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash]);

  return (
    <>
      <Header />
      <div className="bg-main-100 dark:bg-main-950 lg:bg-[url('/src/assets/bg-new4.jpg')] bg-cover bg-fixed">
        <main className="max-w-3xl mx-auto bg-main-50 dark:bg-main-950 p-6 rounded-lg text-main-0 dark:text-main-1000 text-left leading-relaxed break-words">
          {!translated && <p className="mb-4 font-semibold">{t("privacyNote.englishOnly")}</p>}
          <article lang={translated ? i18n.language : "en"} className="flex flex-col gap-8">
            <header className="flex flex-col gap-2">
              <h1 className="text-3xl font-black text-main-800 dark:text-main-200">{t("privacy.title")}</h1>
              <p className="text-sm">{t("privacy.updated")}</p>
              <p>{t("privacy.intro")}</p>
            </header>

            <nav aria-label={t("privacy.contents")}>
              <ol className="list-decimal ml-6">
                {SECTIONS.map((id) => (
                  <li key={id}>
                    <a className={LINK} href={`#${id}`}>{section(id).title}</a>
                  </li>
                ))}
              </ol>
            </nav>

            {SECTIONS.map((id) => {
              const { title, p = [], li = [] } = section(id);
              return (
                <section key={id} id={id} className="flex flex-col gap-3 scroll-mt-24">
                  <h2 className="text-xl font-bold">
                    {title}{" "}
                    <a className={LINK} href={`#${id}`} aria-label={`${t("privacy.linkTo")}: ${title}`}>#</a>
                  </h2>
                  {p.map((text) => <p key={text}>{text}</p>)}
                  {id === "cookies" && <p>{t("trip.privacy", { lng: translated ? i18n.language : "en" })}</p>}
                  {li.length > 0 && (
                    <ul className="list-disc! ml-6 flex flex-col gap-1">
                      {li.map((text) => <li key={text}>{text}</li>)}
                    </ul>
                  )}
                  {id === "cookies" && (
                    // fixed layout: long cookie names wrap instead of widening the page
                    <table className="w-full table-fixed border-collapse text-sm">
                      <thead>
                        <tr>
                          {cookies.head.map((text) => (
                            <th key={text} className="border border-current/30 p-2 text-left align-top">{text}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {cookies.rows.map((row) => (
                          <tr key={row[0]}>
                            {row.map((text, i) => (
                              <td key={i} className="border border-current/30 p-2 align-top [overflow-wrap:anywhere]">{text}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              );
            })}
          </article>
          <p className="mt-8">
            <a className={LINK} href="mailto:info@snowtrekk.com">info@snowtrekk.com</a>
          </p>
        </main>
      </div>
      <Footer />
    </>
  );
}

import { useTranslation } from "react-i18next";
import Footer from "@/components/footer/Footer";
import Header from "@/components/header/Header";
import toolbox from "@/assets/toolbox.png";
import styles from "./maintenance.module.css";
import { useNavigate } from "react-router-dom";

export default function Maintenance() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div>
      <Header />
      <main className={styles.main}>
        <img className={styles.img} src={toolbox} />
        <div className={styles.menu}>
          <h1 className={styles.title}>{t("maintenance.title")}</h1>
          <p className={styles.subtitle}>{t("maintenance.text")}</p>
          <p className={styles.subtitle}>{t("maintenance.soon")}</p>
          <div className={styles.buttonContainer}>
            <button className="button" onClick={() => navigate("/")}>
              {t("notFound.home")}
            </button>
            <button className="button" onClick={() => navigate(-2)}>
              {t("maintenance.back")}
            </button>
            {/* <button className="button" onClick={() => navigate("/")}>
          Surprise me!
        </button> */}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

import { useTranslation } from "react-i18next";
import styles from "./notFound.module.css";
import Header from "@/components/header/Header";
import notFound from "@/assets/404.jpg";
import Footer from "@/components/footer/Footer";
import { useNavigate } from "react-router-dom";
const NotFound = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <div>
      <Header />
      <main className={styles.main}>
        <img className={styles.img} src={notFound} />
        <div className={styles.menu}>
          <h1 className={styles.title}>{t("notFound.title")}</h1>
          <div className={styles.buttonContainer}>
            <button className="button" onClick={() => navigate("/")}>
              {t("notFound.home")}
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
};

export default NotFound;

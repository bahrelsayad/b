import { useLocation } from "react-router-dom";
import { useTranslation } from 'react-i18next';

const NotFound = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const isStore = location.pathname === "/store" || location.pathname.startsWith("/store/");

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-white">
      <div className="text-center px-6">
        <div className="w-20 h-20 rounded-3xl bg-slate-100 flex items-center justify-center mx-auto mb-6">
          <span className="text-4xl">🔍</span>
        </div>
        <h1 className="text-5xl font-black text-slate-200 mb-2">404</h1>
        <p className="text-lg text-slate-500 mb-6">{t('errors.pageNotFound')}</p>
        <a
          href={isStore ? "#/store" : "/"}
          className="inline-flex items-center gap-2 bg-slate-800 text-white px-6 py-3 rounded-xl font-bold hover:bg-slate-700 transition-colors"
        >
          {isStore ? t('errors.backToStore') : t('errors.backToHome')}
        </a>
      </div>
    </div>
  );
};

export default NotFound;

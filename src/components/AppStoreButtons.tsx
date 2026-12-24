import { Download } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import appleIcon from "@/assets/apple-icon-navy.webp";

const GOOGLE_PLAY_URL = "https://play.google.com/store/apps/details?id=com.bnanacademy.app&pcampaignid=web_share";
const APP_STORE_URL = "https://apps.apple.com/eg/app/bnan-academy/id6833049572";

const GooglePlayMark = ({ small = false }: { small?: boolean }) => (
  <svg viewBox="0 0 48 52" aria-hidden="true" className={`${small ? "h-7 w-6" : "h-9 w-8"} shrink-0`}>
    <path fill="#00d6ff" d="M3.8 2.6 28 26 3.9 49.5A6.4 6.4 0 0 1 2 44.8V7.2c0-1.8.6-3.4 1.8-4.6Z" />
    <path fill="#ffcf3c" d="m28 26 7.7-7.5 9.1 5.1c2.7 1.5 2.7 3.9.1 5.4l-9.2 5.1L28 26Z" />
    <path fill="#ff4b55" d="M3.8 2.6A6 6 0 0 1 10.7 2l25 14.1-7.7 7.5L3.8 2.6Z" />
    <path fill="#00e676" d="m28 28.4 7.7 7.5-25 14.1a6 6 0 0 1-6.8-.5L28 28.4Z" />
  </svg>
);

type Props = { onDark?: boolean; compact?: boolean; footerStyle?: boolean; heroStyle?: boolean; className?: string };

const AppStoreButtons = ({ onDark = false, compact = false, footerStyle = false, heroStyle = false, className = "" }: Props) => {
  const { pick } = useLanguage();
  const surface = footerStyle
    ? "border-primary-foreground/25 bg-transparent text-primary-foreground hover:border-secondary/60 hover:bg-primary-foreground/5"
    : heroStyle
    ? "border-primary/55 bg-white/75 text-primary shadow-[0_5px_14px_rgba(25,31,63,0.1)] backdrop-blur-sm hover:border-primary hover:bg-white"
    : onDark
    ? "border-secondary/25 bg-transparent text-white hover:border-secondary/45 hover:bg-secondary/5"
    : "border-border bg-card text-foreground hover:border-primary/30";
  const iosSurface = footerStyle
    ? "border-primary-foreground/25 bg-transparent text-primary-foreground hover:border-secondary/60 hover:bg-primary-foreground/5"
    : heroStyle
    ? "border-primary/55 bg-white/75 text-primary shadow-[0_5px_14px_rgba(25,31,63,0.1)] backdrop-blur-sm hover:border-primary hover:bg-white"
    : onDark
    ? "border-secondary/25 bg-transparent text-white hover:border-secondary/45 hover:bg-secondary/5"
    : "border-border bg-card text-foreground hover:border-primary/30";

  return (
    <div className={`grid w-full grid-cols-1 gap-3 ${compact ? "max-w-sm" : "max-w-md md:grid-cols-2"} ${className}`}>
      <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer"
        aria-label={pick("تحميل التطبيق من Google Play", "Download from Google Play")}
        className={`group grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center border shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${footerStyle ? "min-h-[58px] gap-2.5 rounded-2xl px-3.5 py-2" : heroStyle ? "min-h-[46px] gap-1.5 rounded-full px-2.5 py-1.5 sm:min-h-[52px] sm:gap-2 sm:px-3.5" : "min-h-[76px] gap-3 rounded-2xl px-5 py-3"} ${surface}`}>
        <GooglePlayMark small={footerStyle || heroStyle} />
        <span className="min-w-0 text-start" dir="ltr"><span className={`block whitespace-nowrap opacity-55 ${footerStyle || heroStyle ? "text-[7px] sm:text-[8px]" : "text-[10px]"}`}>GET IT ON</span><span className={`block whitespace-nowrap font-semibold ${footerStyle ? "text-base" : heroStyle ? "text-xs sm:text-sm" : "text-lg"}`}>Google Play</span></span>
        <Download className={`h-4 w-4 opacity-0 transition-opacity group-hover:opacity-50 ${heroStyle ? "hidden sm:block" : ""}`} />
      </a>
      <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer"
        aria-label={pick("تحميل التطبيق من App Store", "Download from the App Store")}
        className={`group grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center border shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${footerStyle ? "min-h-[58px] gap-2 rounded-2xl px-3 py-2" : heroStyle ? "min-h-[46px] gap-1.5 rounded-full px-2.5 py-1.5 sm:min-h-[52px] sm:gap-2 sm:px-3.5" : "min-h-[76px] gap-3 rounded-2xl px-4 py-3"} ${iosSurface}`}>
        <img
          src={appleIcon}
          alt=""
          aria-hidden="true"
          className={`${footerStyle || heroStyle ? "h-6 w-6 sm:h-7 sm:w-7" : "h-9 w-9"} ${footerStyle || onDark ? "brightness-0 invert" : ""} shrink-0 object-contain`}
        />
        <span className="min-w-0 text-start" dir="ltr"><span className={`block whitespace-nowrap opacity-55 ${footerStyle || heroStyle ? "text-[6px] sm:text-[7px]" : "text-[10px]"}`}>DOWNLOAD ON THE</span><span className={`block whitespace-nowrap font-semibold ${footerStyle ? "text-base" : heroStyle ? "text-xs sm:text-sm" : "text-lg"}`}>App Store</span></span>
        <Download className={`h-4 w-4 opacity-0 transition-opacity group-hover:opacity-50 ${heroStyle ? "hidden sm:block" : ""}`} />
      </a>
    </div>
  );
};

export default AppStoreButtons;

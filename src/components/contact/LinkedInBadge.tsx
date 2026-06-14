import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useTheme } from "@/components/ui/ThemeProvider";

const SCRIPT_SRC = "https://platform.linkedin.com/badges/js/profile.js";

declare global {
  interface Window {
    LIRenderAll?: () => void;
  }
}

/**
 * Official LinkedIn profile badge, themed to match the site.
 * Re-renders the correct light/dark variant on theme change and falls back
 * to a plain profile link if LinkedIn's script is blocked or unavailable.
 */
const LinkedInBadge = () => {
  const { theme } = useTheme();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;

    const isDark =
      theme === "dark" ||
      (theme === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);

    // Recreate the badge markup so toggling theme renders a fresh badge.
    container.innerHTML = `
      <div class="badge-base LI-profile-badge"
        data-locale="en_US"
        data-size="medium"
        data-theme="${isDark ? "dark" : "light"}"
        data-type="VERTICAL"
        data-vanity="rifkhan107"
        data-version="v1">
        <a class="badge-base__link LI-simple-link"
          href="https://www.linkedin.com/in/rifkhan107?trk=profile-badge"
          target="_blank" rel="noopener noreferrer">Rifkhan Mohamed</a>
      </div>`;

    const render = () => {
      if (typeof window.LIRenderAll === "function") {
        window.LIRenderAll();
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${SCRIPT_SRC}"]`
    );

    if (existing) {
      render();
    } else {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.type = "text/javascript";
      script.onload = render;
      document.body.appendChild(script);
    }
  }, [theme]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="flex justify-center"
    >
      {/* Rounded frame so the LinkedIn iframe blends with the glass card */}
      <div className="rounded-xl overflow-hidden shadow-lg shadow-rifkhan/10 ring-1 ring-border/60">
        <div ref={ref} className="min-h-[280px] flex items-center justify-center" />
      </div>
    </motion.div>
  );
};

export default LinkedInBadge;

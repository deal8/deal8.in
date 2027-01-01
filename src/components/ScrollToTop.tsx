"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setVisible(window.scrollY > 360);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Scroll to top"
      className="fixed bottom-5 right-4 z-30 w-11 h-11 rounded-full bg-slate-900/90 hover:bg-orange-600 text-white shadow-lg shadow-slate-900/20 backdrop-blur flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 active:scale-95 animate-fade-up"
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
}

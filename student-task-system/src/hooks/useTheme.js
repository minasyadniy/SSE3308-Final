import { useEffect } from "react";

export default function useTheme(preference) {
  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    function applyTheme() {
      const dark =
        preference === "dark" ||
        (preference === "system" && media.matches);

      document.documentElement.setAttribute(
        "data-taskbloom-mode",
        dark ? "dark" : "light"
      );
    }

    applyTheme();

    media.addEventListener("change", applyTheme);

    return () => {
      media.removeEventListener("change", applyTheme);

      document.documentElement.removeAttribute(
        "data-taskbloom-mode"
      );
    };
  }, [preference]);
}

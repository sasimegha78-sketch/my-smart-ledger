import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  baseCurrency: string;
  setBaseCurrency: (c: string) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
  baseCurrency: "INR",
  setBaseCurrency: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem("sl-theme") as Theme) ?? "light";
  });
  const [baseCurrency, setBaseCurrencyState] = useState(() => {
    return localStorage.getItem("sl-currency") ?? "INR";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("sl-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  const setBaseCurrency = (c: string) => {
    setBaseCurrencyState(c);
    localStorage.setItem("sl-currency", c);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, baseCurrency, setBaseCurrency }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

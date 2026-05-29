import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { getUser, saveUser } from "@/lib/storage";
import { Language, getTranslation } from "@/lib/translations";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  // Initialize with language from localStorage or user, default to 'en'
  const getInitialLanguage = (): Language => {
    const user = getUser();
    if (user && user.language) {
      return user.language;
    }
    const savedLang = localStorage.getItem("app_language") as Language | null;
    if (savedLang && (savedLang === "en" || savedLang === "gu")) {
      return savedLang;
    }
    return "en";
  };

  const [language, setLanguageState] = useState<Language>(getInitialLanguage());

  // Load language preference on mount and when user changes
  useEffect(() => {
    const loadLanguage = () => {
      const user = getUser();
      if (user && user.language) {
        setLanguageState(user.language);
        localStorage.setItem("app_language", user.language);
      } else {
        // Check if there's a saved language preference in localStorage
        const savedLang = localStorage.getItem("app_language") as Language | null;
        if (savedLang && (savedLang === "en" || savedLang === "gu")) {
          setLanguageState(savedLang);
        }
      }
    };
    
    // Load immediately
    loadLanguage();
    
    // Listen for storage changes (when user logs in and language is saved)
    const handleStorageChange = () => {
      loadLanguage();
    };
    
    // Check periodically for user language changes (when user logs in)
    const interval = setInterval(loadLanguage, 300); // Check every 300ms for faster response
    
    // Listen for custom event when user logs in
    window.addEventListener('user-logged-in', handleStorageChange);
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('user-logged-in', handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    // Save language preference to localStorage immediately
    localStorage.setItem("app_language", lang);
    
    // Also save to user data if user is logged in
    const user = getUser();
    if (user) {
      const updatedUser = { ...user, language: lang };
      saveUser(updatedUser);
    }
  };

  const t = (key: string): string => {
    return getTranslation(key, language);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};

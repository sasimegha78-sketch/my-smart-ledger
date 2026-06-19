import { createContext, useContext, useEffect, useState } from "react";

interface PinContextType {
  pinEnabled: boolean;
  pinLocked: boolean;
  setupPin: (pin: string) => void;
  verifyPin: (pin: string) => boolean;
  disablePin: () => void;
  lockApp: () => void;
  unlockApp: () => void;
}

const PinContext = createContext<PinContextType>({
  pinEnabled: false,
  pinLocked: false,
  setupPin: () => {},
  verifyPin: () => false,
  disablePin: () => {},
  lockApp: () => {},
  unlockApp: () => {},
});

function hashPin(pin: string): string {
  // Simple hash: base64 + salt (not crypto-secure but enough for local UX lock)
  return btoa("sl-pin-" + pin);
}

export function PinProvider({ children }: { children: React.ReactNode }) {
  const [pinEnabled, setPinEnabled] = useState(() => !!localStorage.getItem("sl-pin-hash"));
  const [pinLocked, setPinLocked] = useState(() => !!localStorage.getItem("sl-pin-hash"));

  useEffect(() => {
    // Lock on visibility change (tab switch)
    const handleVisibility = () => {
      if (document.visibilityState === "hidden" && pinEnabled) {
        // Don't lock on brief tab switches, only on explicit lock
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [pinEnabled]);

  const setupPin = (pin: string) => {
    localStorage.setItem("sl-pin-hash", hashPin(pin));
    setPinEnabled(true);
    setPinLocked(false);
  };

  const verifyPin = (pin: string): boolean => {
    const stored = localStorage.getItem("sl-pin-hash");
    return stored === hashPin(pin);
  };

  const disablePin = () => {
    localStorage.removeItem("sl-pin-hash");
    setPinEnabled(false);
    setPinLocked(false);
  };

  const lockApp = () => {
    if (pinEnabled) setPinLocked(true);
  };

  const unlockApp = () => setPinLocked(false);

  return (
    <PinContext.Provider value={{ pinEnabled, pinLocked, setupPin, verifyPin, disablePin, lockApp, unlockApp }}>
      {children}
    </PinContext.Provider>
  );
}

export function usePin() {
  return useContext(PinContext);
}

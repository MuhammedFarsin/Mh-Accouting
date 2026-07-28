import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { DesktopShell } from "./desktop-shell";
import { MobileShell } from "./mobile-shell";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 900);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Public routes render bare (no sidebar/nav)
  if (pathname === "/auth" || pathname.startsWith("/auth/")) {
    return <>{children}</>;
  }

  // During SSR / first paint render nothing to avoid layout flash
  if (isMobile === null) {
    return <div className="min-h-screen bg-background" />;
  }
  return isMobile ? <MobileShell>{children}</MobileShell> : <DesktopShell>{children}</DesktopShell>;
}

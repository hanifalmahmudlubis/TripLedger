"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Mengambil catatan terbaru saat pengguna kembali ke tab ini. */
export function RefreshOnFocus() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);
  return null;
}

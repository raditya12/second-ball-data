"use strict";
// Pilihan bahasa. "/" = Inggris, "/id" = Indonesia. Kunjungan pertama mengikuti bahasa browser, setelah itu pilihan pengunjung.
{
  let pilihan = null; try { pilihan = localStorage.getItem("bahasa"); } catch { }
  if (location.pathname === "/" && (pilihan || navigator.language || "").toLowerCase().startsWith("id")) location.replace("/id" + location.hash);
  document.addEventListener("click", e => {
    const a = e.target.closest(".bhs a"); if (!a) return;
    try { localStorage.setItem("bahasa", a.hreflang); } catch { } a.hash = location.hash;                                  // tetap di halaman yang sama
  });
}

"use strict";
// Pilihan bahasa. Alamat biasa = Inggris, berakhiran /id = Indonesia. Kunjungan pertama mengikuti bahasa browser, setelah itu pilihan pengunjung.
{
  let pilihan = null; try { pilihan = localStorage.getItem("bahasa"); } catch { }
  const alamat = location.pathname.replace(/\/$/, "");
  if (!alamat.endsWith("/id") && (pilihan || navigator.language || "").toLowerCase().startsWith("id")) location.replace(alamat + "/id" + location.hash);
  document.addEventListener("click", e => {
    const a = e.target.closest(".bhs a"); if (!a) return;
    try { localStorage.setItem("bahasa", a.hreflang); } catch { } a.hash = location.hash;                                  // tetap di halaman yang sama
  });
}

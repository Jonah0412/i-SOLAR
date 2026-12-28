// Bahasa Malaysia for the shared price data, which is written in English.
import { assume, commercialPrices, homePrices, type Category, type Product, type Segment } from "../savings";
import type { T } from "./lang";

export const categoryNames: Record<Category, [string, string]> = {
  "Complete systems": ["Complete systems", "Sistem lengkap"],
  Panels: ["Panels", "Panel"],
  Batteries: ["Batteries", "Bateri"],
  "Inverters and mounting": ["Inverters and mounting", "Inverter dan pemasangan"],
  Monitoring: ["Monitoring", "Pemantauan"],
  Services: ["Services", "Perkhidmatan"],
};
export const segmentNotes: Record<Segment, [string, string]> = {
  Home: ["Solar ATAP allows up to 5 kW on single phase and 15 kW on three phase.", "Solar ATAP membenarkan sehingga 5 kW bagi satu fasa dan 15 kW bagi tiga fasa."],
  Business: ["Solar ATAP allows up to your maximum demand, and no more than 1 MW.", "Solar ATAP membenarkan sehingga permintaan maksimum anda, dan tidak melebihi 1 MW."],
  Factory: [
    "Solar ATAP allows up to your maximum demand, and no more than 1 MW. Demand charges are not counted as a saving.",
    "Solar ATAP membenarkan sehingga permintaan maksimum anda, dan tidak melebihi 1 MW. Caj permintaan tidak dikira sebagai penjimatan.",
  ],
};
const malay: Record<string, [string, string]> = {
  panel: ["Panel solar 600 W", "Monohablur, kira-kira 2.7 m². Panel sahaja, tanpa pemasangan."],
  "bat-5": ["Bateri rumah 5 kWh", "Simpan tenaga solar tengah hari untuk waktu malam. Dipasang."],
  "bat-10": ["Bateri rumah 10 kWh", "Untuk penggunaan malam yang lebih tinggi. Dipasang."],
  "bess-100": ["Bateri perniagaan 100 kWh", "Simpanan kabinet untuk kedai dan kilang kecil. Dipasang."],
  "bess-500": ["Kontena ESS 500 kWh", "Simpanan kontena untuk kilang. Dipasang."],
  inverter: ["Inverter grid", "Menukar kuasa panel kepada bekalan utama. Disaizkan mengikut sistem anda."],
  mounting: ["Set pemasangan bumbung", "Rel dan pengapit untuk bumbung logam, jubin atau konkrit rata."],
  monitor: ["Pemantauan I-SOLAR", "Solar, bil, permintaan puncak dan jabatan dalam satu skrin."],
  meters: ["Meter dan penderia", "Meter setengah jam pada bekalan masuk dan setiap kawasan yang ingin dilihat."],
  survey: ["Tinjauan tapak dan reka bentuk", "Pemeriksaan bumbung, pendawaian dan beban, berserta lukisan sistem."],
  atap: ["Permohonan Solar ATAP", "Urusan dokumen untuk sambungan ke grid dan kredit eksport."],
  clean: ["Pembersihan dan penyelenggaraan", "Cuci panel, pemeriksaan dan baik pulih."],
  finance: ["Pembiayaan", "Pilihan pinjaman atau ansuran untuk meringankan kos."],
};

export function productText(p: Product, t: T): [string, string] {
  const sized = [...homePrices, ...commercialPrices].find((s) => p.id === `home-${s.kwp}` || p.id === `biz-${s.kwp}`);
  if (sized) {
    const panels = Math.ceil((sized.kwp * 1000) / assume.panelWatts).toLocaleString("en-US"),
      name = sized.kwp >= 1000 ? `${sized.kwp / 1000} MWp` : `${sized.kwp} kWp`;
    return p.id.startsWith("home")
      ? [t(p.name, `Sistem rumah ${name}`), t(p.detail, `Kira-kira ${panels} panel dan ${sized.kwp * assume.roofPerKwp} m² bumbung. Dipasang.`)]
      : [t(p.name, `Sistem bumbung ${name}`), t(p.detail, `Kira-kira ${panels} panel. Untuk kedai, pejabat dan kilang. Dipasang.`)];
  }
  const [name, detail] = malay[p.id] ?? [p.name, p.detail];
  return [t(p.name, name), t(p.detail, detail)];
}

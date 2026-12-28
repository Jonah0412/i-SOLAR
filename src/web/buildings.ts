// The buildings Malaysians usually ask about, with a typical monthly bill.
import type { Segment } from "../savings";

export type Building = "teres" | "semid" | "banglo" | "kedai" | "kilang";
// A shoplot's roof is small, so its example is held to about 150 m².
export const buildings: { id: Building; segment: Segment; bill: number; roof?: number; en: string; ms: string }[] = [
  { id: "teres", segment: "Home", bill: 250, en: "Terrace house", ms: "Rumah teres" },
  { id: "semid", segment: "Home", bill: 450, en: "Semi-D", ms: "Rumah semi-D" },
  { id: "banglo", segment: "Home", bill: 900, en: "Bungalow", ms: "Banglo" },
  { id: "kedai", segment: "Business", bill: 3000, roof: 150, en: "Shoplot", ms: "Kedai" },
  { id: "kilang", segment: "Factory", bill: 60000, en: "Factory", ms: "Kilang" },
];
export const segmentLabels: Record<Segment, [string, string]> = {
  Home: ["Home", "Rumah"],
  Business: ["Business", "Perniagaan"],
  Factory: ["Factory", "Kilang"],
};

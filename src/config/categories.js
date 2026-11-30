import {
  Video,
  Wind,
  Monitor,
  Zap,
  Armchair,
  PenTool,
  Wrench,
} from "lucide-react";

export const CATEGORY_ICON_MAP = {
  Video,
  Wind,
  Monitor,
  Zap,
  Armchair,
  PenTool,
  Wrench,
};

export function resolveCategoryIcon(iconKey) {
  return CATEGORY_ICON_MAP[iconKey] || Wrench;
}

export const FACILITY_CATEGORIES = [
  {
    label: "Proyektor & Layar",
    iconKey: "Video",
    icon: Video,
    desc: "Proyektor mati, buram, kabel HDMI/VGA bermasalah, atau layar macet.",
  },
  {
    label: "Pendingin Ruangan (AC)",
    iconKey: "Wind",
    icon: Wind,
    desc: "AC tidak dingin, bocor air, mati total, atau suara unit berisik.",
  },
  {
    label: "PC / Jaringan",
    iconKey: "Monitor",
    icon: Monitor,
    desc: "Komputer lab bermasalah, port LAN mati, atau akses Wi-Fi terputus.",
  },
  {
    label: "Kelistrikan & Stop Kontak",
    iconKey: "Zap",
    icon: Zap,
    desc: "Stop kontak rusak, lampu ruang padam, atau kabel berpotensi korslet.",
  },
  {
    label: "Furnitur (Meja/Kursi)",
    iconKey: "Armchair",
    icon: Armchair,
    desc: "Kursi kuliah patah, meja goyang, engsel lepas, atau loker rusak.",
  },
  {
    label: "Sarana Papan Tulis",
    iconKey: "PenTool",
    icon: PenTool,
    desc: "Papan tulis rusak, retak, dudukan lepas, atau perlengkapan kelas.",
  },
];

export const ROOM_OPTIONS = [
  "Lab Komputer 1 (Gedung A Lt. 2)",
  "Lab Sistem Informasi 1 (Gedung SI Lt. 1)",
  "Lab Jaringan & Hardware (Gedung B Lt. 3)",
  "Ruang Kelas C301",
  "Ruang Kelas C302",
  "Ruang Seminar Sarjana",
];

export const ASSET_TYPES = [
  { label: "Pendingin Ruangan (AC)", prefix: "AC" },
  { label: "Proyektor & Layar", prefix: "PRJ" },
  { label: "PC / Jaringan", prefix: "SWT" },
  { label: "Kelistrikan & Stop Kontak", prefix: "ELK" },
  { label: "Furnitur (Meja/Kursi)", prefix: "KRS" },
  { label: "Sarana Papan Tulis", prefix: "WBD" },
  { label: "Lainnya", prefix: "FSL" },
];

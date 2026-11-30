import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ASSET_TYPES,
  FACILITY_CATEGORIES,
  ROOM_OPTIONS,
  resolveCategoryIcon,
} from "../config/categories";
import { SITE_CONFIG } from "../config/siteConfig";
import {
  clearSessionToken,
  getSessionToken,
  isSupabaseConfigured,
  setSessionToken,
} from "../lib/supabase";
import {
  adminUpdateAccountWithSupabase,
  authenticateWithSupabase,
  changePasswordWithSupabase,
  createEvidencePreview,
  deleteCategoryInSupabase,
  deleteReportInSupabase,
  deleteRoomInSupabase,
  dismissResetRequestInSupabase,
  fetchAllSupabaseData,
  insertAssetInSupabase,
  insertCategoryInSupabase,
  insertReportInSupabase,
  insertRoomInSupabase,
  logoutFromSupabase,
  requestResetWithSupabase,
  resetDemoAccountsInSupabase,
  updateAssetInSupabase,
  updateProfileInSupabase,
  updateReportInSupabase,
  updateSettingsInSupabase,
  uploadEvidencePhotoToStorage,
} from "../services/silaporDb";
import { AppContext } from "./useApp";

const STORAGE_KEYS = {
  user: "silapor_user_v1",
  adminProfile: "silapor_admin_v1",
  accounts: "silapor_accounts_v1",
  resetRequests: "silapor_reset_requests_v1",
  reports: "silapor_reports_v1",
  assets: "silapor_assets_v1",
  settings: "silapor_settings_v1",
  rooms: "silapor_rooms_v1",
  categories: "silapor_categories_v1",
};

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const DEFAULT_USER = {
  isLoggedIn: false,
  rememberMe: true,
  accountId: "acc-user",
  username: "user",
  role: "mahasiswa",
  nama: "Mikhel Febian",
  nim: "2509116056",
  email: "mahasiswa@kampus.ac.id",
  whatsapp: "0812-5432-8910",
};

const DEFAULT_ADMIN_PROFILE = {
  nama: "Staf Sarpras",
  nip: "199004122020121003",
  jabatan: "Koordinator Sarana Prasarana",
  email: "sarpras@kampus.ac.id",
  whatsapp: "0811-2233-4455",
};

const DEFAULT_ACCOUNTS = [
  {
    id: "acc-user",
    username: "user",
    password: "user123",
    role: "mahasiswa",
    label: "Mahasiswa",
  },
  {
    id: "acc-admin",
    username: "admin",
    password: "admn123",
    role: "admin",
    label: "Admin Sarpras",
  },
];

const INITIAL_REPORTS = [
  {
    id: "SI-101",
    lokasi: "Lab Sistem Informasi 1 (Gedung SI Lt. 1)",
    kategori: "Pendingin Ruangan (AC)",
    judul: "AC bocor dekat meja instruktur",
    deskripsi:
      "Tetesan air AC mulai mengenai stop kontak di lantai bawah meja pengajar dan kabel proyektor, berpotensi korsleting listrik saat praktikum berlangsung.",
    status: "Menunggu",
    urgensi: "Tinggi",
    tanggal: "30 Nov 2026, 09:30 WITA",
    pelapor: "Mikhel Febian",
    nimPelapor: "2509116056",
    teknisi: "Belum ditugaskan",
    fotoUrl: createEvidencePreview(
      "#SI-101",
      "AC Bocor Dekat Meja Instruktur",
      "Lab Sistem Informasi 1 • ac_bocor_labsi1.jpg"
    ),
    fotoNama: "ac_bocor_labsi1.jpg",
    alasanPenolakan: "",
  },
  {
    id: "SI-102",
    lokasi: "Lab Komputer 1 (Gedung A Lt. 2)",
    kategori: "Proyektor & Layar",
    judul: "Proyektor tidak menyala",
    deskripsi:
      "Saat perkuliahan Pemrograman Web di Lab Komputer 1, proyektor tiba-tiba mati mendadak setelah 15 menit pemakaian dan lampu indikator berkedip merah.",
    status: "Diproses",
    urgensi: "Tinggi",
    tanggal: "30 Nov 2026, 09:15 WITA",
    pelapor: "Mikhel Febian",
    nimPelapor: "2509116056",
    teknisi: "Pak Rahmat (Sarpras)",
    fotoUrl: createEvidencePreview(
      "#SI-102",
      "Proyektor Tidak Menyala",
      "Lab Komputer 1 • proyektor_lab1_error.jpg"
    ),
    fotoNama: "proyektor_lab1_error.jpg",
    alasanPenolakan: "",
  },
  {
    id: "SI-100",
    lokasi: "Ruang Kelas C302",
    kategori: "Furnitur (Meja/Kursi)",
    judul: "Kursi kuliah rusak di baris depan",
    deskripsi:
      "Dua kursi kuliah engsel lipatnya patah sehingga tidak bisa dipakai mahasiswa saat kelas berlangsung.",
    status: "Menunggu",
    urgensi: "Sedang",
    tanggal: "29 Nov 2026, 13:10 WITA",
    pelapor: "Dr. Hendra Saputra",
    nimPelapor: "Dosen Pengampu",
    teknisi: "Belum ditugaskan",
    fotoUrl: createEvidencePreview(
      "#SI-100",
      "Kursi Kuliah Rusak Baris Depan",
      "Ruang Kelas C302 • kursi_c302_depan.jpg"
    ),
    fotoNama: "kursi_c302_depan.jpg",
    alasanPenolakan: "",
  },
  {
    id: "SI-099",
    lokasi: "Ruang Kelas C302",
    kategori: "Furnitur (Meja/Kursi)",
    judul: "Kursi rusak dan sandaran patah",
    deskripsi:
      "Kursi baris ke-3 tidak dapat digunakan karena baut engsel lepas dan miring.",
    status: "Ditolak",
    urgensi: "Rendah",
    tanggal: "25 Nov 2026, 11:05 WITA",
    pelapor: "Mikhel Febian",
    nimPelapor: "2509116056",
    teknisi: "-",
    fotoUrl: createEvidencePreview(
      "#SI-099",
      "Kursi Rusak & Sandaran Patah",
      "Ruang Kelas C302 • kursi_c302.jpg"
    ),
    fotoNama: "kursi_c302.jpg",
    alasanPenolakan:
      "Laporan duplikat. Kerusakan kursi di Ruang C302 sudah tercatat pada tiket #SI-097 dan sedang dijadwalkan penggantian.",
  },
  {
    id: "SI-095",
    lokasi: "Lab Jaringan & Hardware (Gedung B Lt. 3)",
    kategori: "PC / Jaringan",
    judul: "Switch port mati di rak 2",
    deskripsi:
      "Port 4 hingga 8 pada switch rak 2 tidak mendeteksi koneksi kabel LAN mahasiswa.",
    status: "Selesai",
    urgensi: "Sedang",
    tanggal: "20 Nov 2026, 08:30 WITA",
    pelapor: "Mikhel Febian",
    nimPelapor: "2509116056",
    teknisi: "Pak Hendra (IT Support)",
    fotoUrl: createEvidencePreview(
      "#SI-095",
      "Switch Port Mati di Rak 2",
      "Lab Jaringan & Hardware • switch_rak2.jpg"
    ),
    fotoNama: "switch_rak2.jpg",
    alasanPenolakan: "",
  },
];

const INITIAL_ASSETS = [
  {
    code: "AST-AC-014",
    name: "AC Split Daikin 2 PK",
    room: "Lab SI 1 (Lantai 2)",
    condition: "Perbaikan",
    report: "1 Laporan (#SI-101)",
    inspected: "29 Nov 2026",
  },
  {
    code: "AST-PRJ-008",
    name: "Epson EB-X51 Proyektor",
    room: "Lab Komputer 1",
    condition: "Perbaikan",
    report: "1 Laporan (#SI-102)",
    inspected: "30 Nov 2026",
  },
  {
    code: "AST-KRS-042",
    name: "Kursi Kuliah Chitose",
    room: "Ruang C302",
    condition: "Rusak",
    report: "1 Laporan (#SI-099)",
    inspected: "25 Nov 2026",
  },
  {
    code: "AST-SWT-003",
    name: "Cisco Catalyst 24-Port Switch",
    room: "Lab Jaringan",
    condition: "Baik",
    report: "Selesai (#SI-095)",
    inspected: "20 Nov 2026",
  },
  {
    code: "AST-AC-009",
    name: "AC Cassette Panasonic 3 PK",
    room: "Lab Multimedia",
    condition: "Baik",
    report: "Tidak ada keluhan",
    inspected: "18 Nov 2026",
  },
  {
    code: "AST-WBD-011",
    name: "Papan Tulis Kaca Magnetic",
    room: "Ruang D104",
    condition: "Baik",
    report: "Selesai (#SI-098)",
    inspected: "15 Nov 2026",
  },
];

const INITIAL_SETTINGS = {
  verifLimit: "6",
  minorLimit: "24h",
  majorLimit: "3-7",
  autoEscalate: true,
  emailNotify: true,
  requireRejectReason: true,
  holidayMode: false,
};

const INITIAL_MASTER_CATEGORIES = ASSET_TYPES.map((type, idx) => {
  const matched = FACILITY_CATEGORIES.find((c) => c.label === type.label);
  return {
    id: idx + 1,
    label: type.label,
    iconKey: matched?.iconKey || "Wrench",
    desc: matched?.desc || "Fasilitas pendukung kampus lainnya.",
    prefix: type.prefix,
    isReportCategory: Boolean(matched),
    sortOrder: idx + 1,
  };
});

const INITIAL_MASTER_ROOMS = ROOM_OPTIONS.map((name, idx) => ({
  id: idx + 1,
  name,
  sort_order: idx + 1,
}));

function loadInitialUser() {
  try {
    const sessionRaw = sessionStorage.getItem(STORAGE_KEYS.user);
    if (sessionRaw) {
      const parsed = JSON.parse(sessionRaw);
      if (parsed?.isLoggedIn) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  const saved = loadFromStorage(STORAGE_KEYS.user, null);
  if (saved) return saved;
  return isSupabaseConfigured
    ? {
        isLoggedIn: false,
        rememberMe: true,
        accountId: "",
        username: "",
        role: "mahasiswa",
        nama: "",
        nim: "",
        email: "",
        whatsapp: "",
      }
    : DEFAULT_USER;
}

function formatNowWita() {
  const now = new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${now} WITA`;
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(loadInitialUser);
  const [adminProfile, setAdminProfile] = useState(() =>
    isSupabaseConfigured
      ? { nama: "", nip: "", jabatan: "", email: "", whatsapp: "" }
      : loadFromStorage(STORAGE_KEYS.adminProfile, DEFAULT_ADMIN_PROFILE)
  );
  const [accounts, setAccounts] = useState(() =>
    isSupabaseConfigured
      ? []
      : loadFromStorage(STORAGE_KEYS.accounts, DEFAULT_ACCOUNTS)
  );
  const [resetRequests, setResetRequests] = useState(() =>
    isSupabaseConfigured
      ? []
      : loadFromStorage(STORAGE_KEYS.resetRequests, [])
  );
  const [reports, setReports] = useState(() =>
    isSupabaseConfigured
      ? []
      : loadFromStorage(STORAGE_KEYS.reports, INITIAL_REPORTS)
  );
  const [assets, setAssets] = useState(() =>
    isSupabaseConfigured
      ? []
      : loadFromStorage(STORAGE_KEYS.assets, INITIAL_ASSETS)
  );
  const [settings, setSettings] = useState(() =>
    isSupabaseConfigured
      ? INITIAL_SETTINGS
      : loadFromStorage(STORAGE_KEYS.settings, INITIAL_SETTINGS)
  );
  const [masterCategories, setMasterCategories] = useState(() =>
    loadFromStorage(STORAGE_KEYS.categories, INITIAL_MASTER_CATEGORIES)
  );
  const [masterRooms, setMasterRooms] = useState(() =>
    loadFromStorage(STORAGE_KEYS.rooms, INITIAL_MASTER_ROOMS)
  );
  const [siteConfig, setSiteConfig] = useState(SITE_CONFIG);

  const [dbConnected, setDbConnected] = useState(false);
  const [masterMigrated, setMasterMigrated] = useState(false);
  const [rlsReady, setRlsReady] = useState(false);
  const [isLoadingDb, setIsLoadingDb] = useState(isSupabaseConfigured);
  const [dbError, setDbError] = useState("");

  const handleDbDisconnect = useCallback((err) => {
    clearSessionToken();
    setDbConnected(false);
    setUser((prev) => ({ ...prev, isLoggedIn: false }));
    setAccounts([]);
    setReports([]);
    setAssets([]);
    setResetRequests([]);
    setDbError(
      err?.message ||
        "Koneksi ke database Supabase gagal. Silakan periksa jaringan lalu muat ulang."
    );
  }, []);

  const applySupabaseSnapshot = useCallback((snapshot) => {
    if (!snapshot) return;

    if (snapshot.sessionInfo?.ok) {
      const { accountId, username, role, profile } = snapshot.sessionInfo;
      if (role === "admin") {
        setUser((prev) => ({
          ...prev,
          isLoggedIn: true,
          accountId,
          username,
          role: "admin",
        }));
        setAdminProfile({
          nama: profile?.nama || DEFAULT_ADMIN_PROFILE.nama,
          nip: profile?.nim_nip || DEFAULT_ADMIN_PROFILE.nip,
          jabatan: profile?.jabatan || DEFAULT_ADMIN_PROFILE.jabatan,
          email: profile?.email || DEFAULT_ADMIN_PROFILE.email,
          whatsapp: profile?.whatsapp || DEFAULT_ADMIN_PROFILE.whatsapp,
        });
      } else {
        setUser((prev) => ({
          ...prev,
          isLoggedIn: true,
          accountId,
          username,
          role: "mahasiswa",
          nama: profile?.nama || "",
          nim: profile?.nim_nip || username || "",
          email: profile?.email || "",
          whatsapp: profile?.whatsapp || "",
        }));
      }
    } else if (snapshot.rlsSessionReady && getSessionToken()) {
      clearSessionToken();
      setUser((prev) => ({ ...prev, isLoggedIn: false }));
    }

    setAccounts(snapshot.accounts || []);
    setReports(snapshot.reports || []);
    setAssets(snapshot.assets || []);
    setResetRequests(snapshot.resetRequests || []);
    if (snapshot.settings) {
      setSettings(snapshot.settings);
    }
    if (snapshot.masterCategories && snapshot.masterCategories.length > 0) {
      setMasterCategories(snapshot.masterCategories);
    }
    if (snapshot.masterRooms && snapshot.masterRooms.length > 0) {
      setMasterRooms(snapshot.masterRooms);
    }
    if (snapshot.siteSettings) {
      setSiteConfig(snapshot.siteSettings);
    }
    setMasterMigrated(Boolean(snapshot.masterMigrated));
    setRlsReady(Boolean(snapshot.rlsSessionReady));
  }, []);

  const refreshDatabase = useCallback(
    async ({ silent = false } = {}) => {
      if (!isSupabaseConfigured) {
        setDbConnected(false);
        setIsLoadingDb(false);
        setDbError("");
        return { ok: false, mode: "local" };
      }

      if (!silent) {
        setIsLoadingDb(true);
      }
      try {
        const snapshot = await fetchAllSupabaseData();
        applySupabaseSnapshot(snapshot);
        setDbConnected(true);
        setDbError("");
        return { ok: true, mode: "supabase" };
      } catch (err) {
        handleDbDisconnect(err);
        return { ok: false, mode: "local", message: err?.message };
      } finally {
        if (!silent) {
          setIsLoadingDb(false);
        }
      }
    },
    [applySupabaseSnapshot, handleDbDisconnect]
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;

    fetchAllSupabaseData()
      .then((snapshot) => {
        if (cancelled) return;
        applySupabaseSnapshot(snapshot);
        setDbConnected(true);
        setDbError("");
      })
      .catch((err) => {
        if (cancelled) return;
        handleDbDisconnect(err);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDb(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applySupabaseSnapshot, handleDbDisconnect]);

  useEffect(() => {
    if (!isSupabaseConfigured || !dbConnected || !user.isLoggedIn) return;

    const syncIfVisible = () => {
      if (document.visibilityState === "visible") {
        void refreshDatabase({ silent: true });
      }
    };

    const timer = setInterval(syncIfVisible, 30000);
    document.addEventListener("visibilitychange", syncIfVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", syncIfVisible);
    };
  }, [dbConnected, user.isLoggedIn, refreshDatabase]);

  useEffect(() => {
    try {
      const localCopy = {
        ...user,
        isLoggedIn: user.rememberMe ? user.isLoggedIn : false,
      };
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(localCopy));

      if (user.isLoggedIn) {
        sessionStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      } else {
        sessionStorage.removeItem(STORAGE_KEYS.user);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [user]);

  useEffect(() => {
    if (isSupabaseConfigured && dbConnected) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.adminProfile,
        JSON.stringify(adminProfile)
      );
      localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
      localStorage.setItem(
        STORAGE_KEYS.resetRequests,
        JSON.stringify(resetRequests)
      );
      localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(reports));
      localStorage.setItem(STORAGE_KEYS.assets, JSON.stringify(assets));
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
      localStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(masterRooms));
      localStorage.setItem(
        STORAGE_KEYS.categories,
        JSON.stringify(masterCategories)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    dbConnected,
    adminProfile,
    accounts,
    resetRequests,
    reports,
    assets,
    settings,
    masterRooms,
    masterCategories,
  ]);

  const facilityCategories = useMemo(
    () =>
      masterCategories
        .filter((cat) => cat.isReportCategory !== false)
        .map((cat) => ({
          id: cat.id,
          label: cat.label,
          iconKey: cat.iconKey,
          icon: resolveCategoryIcon(cat.iconKey),
          desc: cat.desc,
          prefix: cat.prefix,
        })),
    [masterCategories]
  );

  const assetTypes = useMemo(
    () =>
      masterCategories.map((cat) => ({
        id: cat.id,
        label: cat.label,
        prefix: cat.prefix,
      })),
    [masterCategories]
  );

  const roomOptions = useMemo(
    () => masterRooms.map((r) => r.name),
    [masterRooms]
  );

  const login = (role, rememberMe = true) => {
    setUser((prev) => ({ ...prev, isLoggedIn: true, role, rememberMe }));
  };

  const authenticate = async (identifier, password, rememberMe = true) => {
    if (isSupabaseConfigured && dbConnected) {
      const result = await authenticateWithSupabase(identifier, password);
      if (result?.ok) {
        if (result.sessionToken) {
          setSessionToken(result.sessionToken, rememberMe);
        }

        if (result.role === "admin") {
          setUser((prev) => ({
            ...prev,
            isLoggedIn: true,
            rememberMe,
            accountId: result.accountId || "acc-admin",
            username: result.username || "admin",
            role: "admin",
          }));
          if (result.profile) {
            setAdminProfile({
              nama: result.profile.nama || DEFAULT_ADMIN_PROFILE.nama,
              nip: result.profile.nim_nip || DEFAULT_ADMIN_PROFILE.nip,
              jabatan: result.profile.jabatan || DEFAULT_ADMIN_PROFILE.jabatan,
              email: result.profile.email || DEFAULT_ADMIN_PROFILE.email,
              whatsapp:
                result.profile.whatsapp || DEFAULT_ADMIN_PROFILE.whatsapp,
            });
          }
        } else {
          setUser((prev) => ({
            ...prev,
            isLoggedIn: true,
            rememberMe,
            accountId: result.accountId || "acc-user",
            username: result.username || identifier.trim(),
            role: "mahasiswa",
            nama: result.profile?.nama || prev.nama,
            nim: result.profile?.nim_nip || result.username || prev.nim,
            email: result.profile?.email || prev.email,
            whatsapp: result.profile?.whatsapp || prev.whatsapp,
          }));
        }

        await refreshDatabase();
        return { ok: true, role: result.role };
      }

      return {
        ok: false,
        message:
          result?.message ||
          "Username/NIM atau password tidak valid. Silakan coba kembali.",
      };
    }

    const id = identifier.trim().toLowerCase();
    const pass = password.trim();

    const matchedAccount = accounts.find((acc) => {
      const matchUsername = acc.username.toLowerCase() === id;
      const matchEmail =
        (acc.role === "mahasiswa" && user.email.toLowerCase() === id) ||
        (acc.role === "admin" && adminProfile.email.toLowerCase() === id);
      return (matchUsername || matchEmail) && acc.password === pass;
    });

    if (matchedAccount) {
      login(matchedAccount.role, rememberMe);
      return { ok: true, role: matchedAccount.role };
    }

    return {
      ok: false,
      message: "Username atau password tidak valid. Silakan coba kembali.",
    };
  };

  const changeOwnPassword = async (role, currentPassword, newPassword) => {
    if (isSupabaseConfigured && dbConnected) {
      return changePasswordWithSupabase(role, currentPassword, newPassword);
    }

    const account = accounts.find((acc) => acc.role === role);
    if (!account) {
      return { ok: false, message: "Akun tidak ditemukan." };
    }
    if (account.password !== currentPassword.trim()) {
      return { ok: false, message: "Password saat ini tidak sesuai." };
    }
    if (newPassword.trim().length < 6) {
      return {
        ok: false,
        message: "Password baru minimal terdiri dari 6 karakter.",
      };
    }

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === account.id
          ? { ...acc, password: newPassword.trim() }
          : acc
      )
    );
    return { ok: true, message: "Password berhasil diperbarui." };
  };

  const adminUpdateAccount = async (accountId, { username, newPassword }) => {
    const cleanUser = username?.trim();
    const cleanPass = newPassword?.trim();

    if (isSupabaseConfigured && dbConnected) {
      const result = await adminUpdateAccountWithSupabase(accountId, {
        username: cleanUser,
        newPassword: cleanPass,
      });
      if (result?.ok) {
        if (cleanUser) {
          setAccounts((prev) =>
            prev.map((acc) =>
              acc.id === accountId ? { ...acc, username: cleanUser } : acc
            )
          );
        }
        if (cleanPass) {
          setResetRequests((prev) =>
            prev.filter((req) => req.id !== accountId)
          );
        }
      }
      return result;
    }

    if (cleanUser !== undefined) {
      if (!cleanUser) {
        return { ok: false, message: "Username tidak boleh kosong." };
      }
      if (/\s/.test(cleanUser)) {
        return { ok: false, message: "Username tidak boleh mengandung spasi." };
      }
      const duplicate = accounts.some(
        (acc) =>
          acc.id !== accountId &&
          acc.username.toLowerCase() === cleanUser.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          message: "Username sudah digunakan oleh akun lain.",
        };
      }
    }

    if (cleanPass && cleanPass.length < 6) {
      return {
        ok: false,
        message: "Password baru minimal terdiri dari 6 karakter.",
      };
    }

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === accountId
          ? {
              ...acc,
              ...(cleanUser ? { username: cleanUser } : {}),
              ...(cleanPass ? { password: cleanPass } : {}),
            }
          : acc
      )
    );
    if (cleanPass) {
      setResetRequests((prev) => prev.filter((req) => req.id !== accountId));
    }
    return { ok: true, message: "Kredensial akun berhasil diperbarui." };
  };

  const requestPasswordReset = async (identifier, note = "") => {
    const requestedAt = formatNowWita();
    if (isSupabaseConfigured && dbConnected) {
      const result = await requestResetWithSupabase(
        identifier,
        note,
        requestedAt
      );
      if (result?.ok && result.request) {
        setResetRequests((prev) => [
          result.request,
          ...prev.filter((item) => item.id !== result.request.id),
        ]);
      }
      return {
        ok: Boolean(result?.ok),
        message: result?.message || "Gagal mengirim permintaan reset password.",
      };
    }

    const id = identifier.trim().toLowerCase();
    if (!id) {
      return {
        ok: false,
        message: "Masukkan username atau email akun terlebih dahulu.",
      };
    }

    const matchedAccount = accounts.find((acc) => {
      const matchUsername = acc.username.toLowerCase() === id;
      const matchEmail =
        (acc.role === "mahasiswa" && user.email.toLowerCase() === id) ||
        (acc.role === "admin" && adminProfile.email.toLowerCase() === id);
      return matchUsername || matchEmail;
    });

    if (!matchedAccount) {
      return {
        ok: false,
        message: "Akun tidak ditemukan pada sistem.",
      };
    }

    const newReq = {
      id: matchedAccount.id,
      username: matchedAccount.username,
      role: matchedAccount.role,
      label: matchedAccount.label,
      note: note.trim(),
      requestedAt,
    };

    setResetRequests((prev) => [
      newReq,
      ...prev.filter((item) => item.id !== matchedAccount.id),
    ]);
    return {
      ok: true,
      message:
        "Permintaan reset password berhasil dikirim ke Admin Sarpras.",
    };
  };

  const dismissResetRequest = async (accountId) => {
    if (isSupabaseConfigured && dbConnected) {
      await dismissResetRequestInSupabase(accountId);
    }
    setResetRequests((prev) => prev.filter((req) => req.id !== accountId));
  };

  const resetDemoAccounts = async () => {
    if (isSupabaseConfigured && dbConnected) {
      await resetDemoAccountsInSupabase();
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === "acc-user"
            ? { ...acc, username: "user" }
            : acc.id === "acc-admin"
              ? { ...acc, username: "admin" }
              : acc
        )
      );
      setResetRequests([]);
      return;
    }

    setAccounts(DEFAULT_ACCOUNTS);
    setResetRequests([]);
  };

  const logout = () => {
    if (isSupabaseConfigured && dbConnected) {
      void logoutFromSupabase();
      clearSessionToken();
      setReports([]);
      setAssets([]);
      setAccounts([]);
      setResetRequests([]);
    }
    setUser((prev) => ({ ...prev, isLoggedIn: false }));
  };

  const updateProfile = async (updated) => {
    if (isSupabaseConfigured && dbConnected) {
      await updateProfileInSupabase(user.accountId || "acc-user", updated);
    }
    setUser((prev) => ({ ...prev, ...updated }));
  };

  const updateAdminProfile = async (updated) => {
    if (isSupabaseConfigured && dbConnected) {
      const adminAccId =
        user.role === "admin" && user.accountId ? user.accountId : "acc-admin";
      await updateProfileInSupabase(adminAccId, updated);
    }
    setAdminProfile((prev) => ({ ...prev, ...updated }));
  };

  const addReport = async ({
    lokasi,
    kategori,
    urgensi = "Sedang",
    deskripsi,
    fotoFile = null,
    fotoUrl,
    fotoNama,
  }) => {
    const maxNum = reports.reduce((max, item) => {
      const parsed = Number.parseInt(item.id.replace("SI-", ""), 10);
      return Number.isNaN(parsed) ? max : Math.max(max, parsed);
    }, 102);
    const nextId = `SI-${maxNum + 1}-${String(Date.now()).slice(-3)}`;
    const displayId = isSupabaseConfigured && dbConnected ? nextId : `SI-${maxNum + 1}`;
    let finalFotoUrl = fotoUrl;

    if (isSupabaseConfigured && dbConnected) {
      try {
        if (fotoFile) {
          finalFotoUrl = await uploadEvidencePhotoToStorage(
            displayId,
            user.nim || user.accountId,
            fotoFile
          );
        }
        const newReport = {
          id: displayId,
          lokasi,
          kategori,
          judul: `${kategori} - ${lokasi.split("(")[0].trim()}`,
          deskripsi,
          status: "Menunggu",
          urgensi,
          tanggal: formatNowWita(),
          pelapor: user.nama,
          nimPelapor: user.nim,
          teknisi: "Menunggu verifikasi admin",
          fotoUrl: finalFotoUrl,
          fotoNama: fotoNama || fotoFile?.name || "lampiran-foto.jpg",
          alasanPenolakan: "",
        };
        await insertReportInSupabase(newReport);
        setReports((prev) => [newReport, ...prev]);
        return { ok: true, report: newReport };
      } catch (err) {
        return {
          ok: false,
          message:
            err?.message || "Gagal menyimpan laporan atau foto ke database.",
        };
      }
    }

    const newReport = {
      id: displayId,
      lokasi,
      kategori,
      judul: `${kategori} - ${lokasi.split("(")[0].trim()}`,
      deskripsi,
      status: "Menunggu",
      urgensi,
      tanggal: formatNowWita(),
      pelapor: user.nama,
      nimPelapor: user.nim,
      teknisi: "Menunggu verifikasi admin",
      fotoUrl: finalFotoUrl,
      fotoNama: fotoNama || "lampiran-foto.jpg",
      alasanPenolakan: "",
    };

    setReports((prev) => [newReport, ...prev]);
    return { ok: true, report: newReport };
  };

  const cancelReport = async (id) => {
    const target = reports.find((item) => item.id === id);
    if (!target || target.status !== "Menunggu") {
      return {
        ok: false,
        message: "Hanya laporan berstatus Menunggu yang dapat dibatalkan.",
      };
    }

    if (isSupabaseConfigured && dbConnected) {
      try {
        await deleteReportInSupabase(id, target.fotoUrl);
      } catch (err) {
        return {
          ok: false,
          message: err?.message || "Gagal membatalkan laporan di database.",
        };
      }
    }

    setReports((prev) => prev.filter((item) => item.id !== id));
    return {
      ok: true,
      message: `Laporan #${id} berhasil dibatalkan.`,
    };
  };

  const updateReportStatus = async (id, status, extra = {}) => {
    const targetReport = reports.find((item) => item.id === id);
    const updatedAssetsList = [];

    if (targetReport && (status === "Diproses" || status === "Selesai")) {
      const today = new Date().toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const roomBase = targetReport.lokasi
        .split("(")[0]
        .trim()
        .toLowerCase()
        .replace("sistem informasi", "si")
        .replace("ruang kelas ", "ruang ");

      const matchedType = assetTypes.find(
        (t) => t.label === targetReport.kategori
      );
      const typePrefix = matchedType?.prefix;

      assets.forEach((asset) => {
        const assetRoom = asset.room.toLowerCase();
        const matchesTicket = asset.report.includes(`#${id}`);
        const matchesRoom =
          roomBase.length >= 3 &&
          (assetRoom.includes(roomBase) ||
            roomBase.includes(assetRoom.split("(")[0].trim()));
        const matchesType =
          !typePrefix || asset.code.toUpperCase().includes(`-${typePrefix}-`);

        if (!matchesTicket && !(matchesRoom && matchesType)) return;

        updatedAssetsList.push({
          ...asset,
          condition: status === "Selesai" ? "Baik" : "Perbaikan",
          report:
            status === "Selesai" ? `Selesai (#${id})` : `1 Laporan (#${id})`,
          inspected: today,
        });
      });
    }

    if (isSupabaseConfigured && dbConnected) {
      await updateReportInSupabase(id, status, extra);
      if (updatedAssetsList.length > 0) {
        await Promise.all(
          updatedAssetsList.map((a) =>
            updateAssetInSupabase(a.code, {
              condition: a.condition,
              report: a.report,
              inspected: a.inspected,
            })
          )
        );
      }
    }

    setReports((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status, ...extra } : item
      )
    );

    if (updatedAssetsList.length > 0) {
      const byCode = new Map(updatedAssetsList.map((a) => [a.code, a]));
      setAssets((prev) => prev.map((a) => byCode.get(a.code) || a));
    }
  };

  const addAsset = async ({ code, name, room, condition }) => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      return { ok: false, message: "Kode aset wajib diisi." };
    }
    const isDuplicate = assets.some(
      (asset) => asset.code.toUpperCase() === cleanCode
    );
    if (isDuplicate) {
      return {
        ok: false,
        message: `Kode aset ${cleanCode} sudah terdaftar. Gunakan kode lain.`,
      };
    }

    const today = new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const newAsset = {
      code: cleanCode,
      name: name.trim(),
      room: room.trim(),
      condition,
      report: "Tidak ada keluhan",
      inspected: today,
    };

    if (isSupabaseConfigured && dbConnected) {
      try {
        await insertAssetInSupabase(newAsset);
      } catch (err) {
        return {
          ok: false,
          message: err?.message || "Gagal menyimpan aset baru ke database.",
        };
      }
    }

    setAssets((prev) => [newAsset, ...prev]);
    return { ok: true, asset: newAsset };
  };

  const updateAssetCondition = async (code, condition) => {
    const today = new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    if (isSupabaseConfigured && dbConnected) {
      await updateAssetInSupabase(code, { condition, inspected: today });
    }
    setAssets((prev) =>
      prev.map((a) =>
        a.code === code ? { ...a, condition, inspected: today } : a
      )
    );
  };

  const updateSettings = async (nextSettings) => {
    const merged = { ...settings, ...nextSettings };
    if (isSupabaseConfigured && dbConnected) {
      await updateSettingsInSupabase(merged);
    }
    setSettings(merged);
  };

  const addRoom = async (name) => {
    const cleanName = name.trim();
    if (!cleanName) {
      return { ok: false, message: "Nama ruangan wajib diisi." };
    }
    if (
      masterRooms.some(
        (r) => r.name.toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      return { ok: false, message: "Ruangan tersebut sudah terdaftar." };
    }

    if (isSupabaseConfigured && dbConnected && masterMigrated) {
      try {
        const inserted = await insertRoomInSupabase(
          cleanName,
          masterRooms.length + 1
        );
        setMasterRooms((prev) => [...prev, inserted]);
        return { ok: true, room: inserted };
      } catch (err) {
        return {
          ok: false,
          message: err?.message || "Gagal menambahkan ruangan ke database.",
        };
      }
    }

    const newRoom = {
      id: Date.now(),
      name: cleanName,
      sort_order: masterRooms.length + 1,
    };
    setMasterRooms((prev) => [...prev, newRoom]);
    return { ok: true, room: newRoom };
  };

  const deleteRoom = async (id) => {
    if (isSupabaseConfigured && dbConnected && masterMigrated) {
      await deleteRoomInSupabase(id);
    }
    setMasterRooms((prev) => prev.filter((r) => r.id !== id));
  };

  const addFacilityCategory = async ({
    label,
    iconKey = "Wrench",
    description = "",
    prefix = "FSL",
  }) => {
    const cleanLabel = label.trim();
    const cleanPrefix = prefix.trim().toUpperCase() || "FSL";
    if (!cleanLabel) {
      return { ok: false, message: "Nama kategori wajib diisi." };
    }
    if (
      masterCategories.some(
        (c) => c.label.toLowerCase() === cleanLabel.toLowerCase()
      )
    ) {
      return { ok: false, message: "Kategori tersebut sudah terdaftar." };
    }

    if (isSupabaseConfigured && dbConnected && masterMigrated) {
      try {
        const inserted = await insertCategoryInSupabase({
          label: cleanLabel,
          iconKey,
          description: description.trim(),
          prefix: cleanPrefix,
          sortOrder: masterCategories.length + 1,
        });
        setMasterCategories((prev) => [...prev, inserted]);
        return { ok: true, category: inserted };
      } catch (err) {
        return {
          ok: false,
          message: err?.message || "Gagal menambahkan kategori ke database.",
        };
      }
    }

    const newCat = {
      id: Date.now(),
      label: cleanLabel,
      iconKey,
      desc: description.trim() || "Fasilitas pendukung kampus.",
      prefix: cleanPrefix,
      isReportCategory: true,
      sortOrder: masterCategories.length + 1,
    };
    setMasterCategories((prev) => [...prev, newCat]);
    return { ok: true, category: newCat };
  };

  const deleteFacilityCategory = async (id) => {
    if (isSupabaseConfigured && dbConnected && masterMigrated) {
      await deleteCategoryInSupabase(id);
    }
    setMasterCategories((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <AppContext.Provider
      value={{
        user,
        adminProfile,
        accounts,
        resetRequests,
        reports,
        assets,
        settings,
        siteConfig,
        facilityCategories,
        assetTypes,
        roomOptions,
        masterCategories,
        masterRooms,
        masterMigrated,
        rlsReady,
        storageMode: isSupabaseConfigured && dbConnected ? "supabase" : "local",
        isSupabaseConfigured,
        dbConnected,
        isLoadingDb,
        dbError,
        refreshDatabase,
        login,
        authenticate,
        logout,
        updateProfile,
        updateAdminProfile,
        changeOwnPassword,
        adminUpdateAccount,
        requestPasswordReset,
        dismissResetRequest,
        resetDemoAccounts,
        addReport,
        cancelReport,
        updateReportStatus,
        addAsset,
        updateAssetCondition,
        updateSettings,
        addRoom,
        deleteRoom,
        addFacilityCategory,
        deleteFacilityCategory,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

/**
 * CẤU HÌNH DÙNG CHUNG CHO TOÀN BỘ DỰ ÁN AI LỚP 6
 * Lưu ý bảo mật: KHÔNG đặt mật khẩu giáo viên ở file này (vì file này công khai trên GitHub).
 * Mật khẩu giáo viên (TEACHER_KEY) chỉ đặt duy nhất bên trong Google Apps Script trên Google Drive của bạn.
 */
window.AI6_CONFIG = {
  // 1. Dán URL Web App Google Apps Script (kết thúc bằng /exec) vào trong dấu ngoặc kép:
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbwZm6Stm7-SpA9Cff-iN1_6ddNW5Oj9hJqahA7_mP0X2hvUtXSzjhLYF9z4JFfHyyaiCw/exec",

  // 2. Danh sách lớp mặc định (đồng bộ theo danh sách khối 6: 6A1 – 6A11):
  DEFAULT_CLASSES: [
    { id: "6A1", name: "6A1", teacher: "", size: 48, note: "" },
    { id: "6A2", name: "6A2", teacher: "", size: 44, note: "" },
    { id: "6A3", name: "6A3", teacher: "", size: 43, note: "" },
    { id: "6A4", name: "6A4", teacher: "", size: 44, note: "" },
    { id: "6A5", name: "6A5", teacher: "", size: 46, note: "" },
    { id: "6A6", name: "6A6", teacher: "", size: 43, note: "" },
    { id: "6A7", name: "6A7", teacher: "", size: 44, note: "" },
    { id: "6A8", name: "6A8", teacher: "", size: 47, note: "" },
    { id: "6A9", name: "6A9", teacher: "", size: 50, note: "" },
    { id: "6A10", name: "6A10", teacher: "", size: 44, note: "" },
    { id: "6A11", name: "6A11", teacher: "", size: 44, note: "" }
  ],

  // 3. Gợi ý tên nhóm mặc định (mỗi lớp 8 nhóm, riêng 6A9 có 9 nhóm; 5–6 HS/nhóm):
  DEFAULT_GROUPS: [
    "Nhóm 1", "Nhóm 2", "Nhóm 3", "Nhóm 4",
    "Nhóm 5", "Nhóm 6", "Nhóm 7", "Nhóm 8"
  ],

  // 4. Danh mục hình thức sản phẩm:
  PRODUCT_FORMATS: [
    "Poster A4",
    "Mind map (Sơ đồ tư duy)",
    "Storyboard 6 khung",
    "Bản chạy thử",
    "Hình thức khác (Slide / Tờ gấp)"
  ]
};

window.AI6_API = (function () {
  const STORAGE_PREFIX = "ai6_duan_v2_";
  const URL_OVERRIDE_KEY = STORAGE_PREFIX + "script_url_override";
  const LOCAL_CLASSES_KEY = STORAGE_PREFIX + "local_classes";
  const LOCAL_GROUPS_KEY = STORAGE_PREFIX + "local_groups";
  const LOCAL_SUBS_KEY = STORAGE_PREFIX + "local_submissions";
  const LOCAL_PIN_HASH_KEY = STORAGE_PREFIX + "local_admin_pin_hash";

  function getScriptUrl() {
    const cfg = (window.AI6_CONFIG && window.AI6_CONFIG.SCRIPT_URL || "").trim();
    const ov = (localStorage.getItem(URL_OVERRIDE_KEY) || "").trim();
    return cfg || ov;
  }

  function setOverrideUrl(url) {
    if (!url) localStorage.removeItem(URL_OVERRIDE_KEY);
    else localStorage.setItem(URL_OVERRIDE_KEY, url.trim());
  }

  function isCloudEnabled() {
    return Boolean(getScriptUrl());
  }

  function readLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeLocal(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  async function hashPin(pin) {
    const text = "ai6_local_salt::" + String(pin || "");
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    // Fallback nhẹ nếu mở bằng file:// không có crypto.subtle
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "fnv_" + (h >>> 0).toString(16);
  }

  function hasLocalPin() {
    return Boolean(localStorage.getItem(LOCAL_PIN_HASH_KEY));
  }

  async function setLocalPin(pin) {
    const h = await hashPin(pin);
    localStorage.setItem(LOCAL_PIN_HASH_KEY, h);
  }

  async function verifyLocalPin(pin) {
    const saved = localStorage.getItem(LOCAL_PIN_HASH_KEY);
    if (!saved) return false;
    return (await hashPin(pin)) === saved;
  }

  function getLocalClasses() {
    const list = readLocal(LOCAL_CLASSES_KEY, null);
    if (Array.isArray(list) && list.length) return list;
    return (window.AI6_CONFIG.DEFAULT_CLASSES || []).map((c) => ({ ...c }));
  }

  function saveLocalClasses(list) { writeLocal(LOCAL_CLASSES_KEY, list); }
  function getLocalGroups() { return readLocal(LOCAL_GROUPS_KEY, []); }
  function saveLocalGroups(list) { writeLocal(LOCAL_GROUPS_KEY, list); }
  function getLocalSubmissions() { return readLocal(LOCAL_SUBS_KEY, []); }
  function saveLocalSubmissions(list) { writeLocal(LOCAL_SUBS_KEY, list); }

  async function postCloud(payload) {
    const url = getScriptUrl();
    if (!url) throw new Error("Chưa cấu hình SCRIPT_URL");
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) throw new Error("Lỗi kết nối HTTP " + resp.status);
    const data = await resp.json();
    if (!data.ok) throw new Error(data.error || "Máy chủ báo lỗi.");
    return data;
  }

  async function getCloud(params) {
    const url = getScriptUrl();
    if (!url) throw new Error("Chưa cấu hình SCRIPT_URL");
    const u = new URL(url);
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") u.searchParams.set(k, String(v));
    });
    const resp = await fetch(u.toString());
    if (!resp.ok) throw new Error("Lỗi kết nối HTTP " + resp.status);
    const data = await resp.json();
    if (!data.ok) throw new Error(data.error || "Máy chủ báo lỗi.");
    return data;
  }

  return {
    STORAGE_PREFIX,
    getScriptUrl,
    setOverrideUrl,
    isCloudEnabled,
    hasLocalPin,
    setLocalPin,
    verifyLocalPin,
    getLocalClasses,
    saveLocalClasses,
    getLocalGroups,
    saveLocalGroups,
    getLocalSubmissions,
    saveLocalSubmissions,
    postCloud,
    getCloud
  };
})();

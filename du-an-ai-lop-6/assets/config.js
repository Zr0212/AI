/**
 * CẤU HÌNH DÙNG CHUNG CHO TOÀN BỘ DỰ ÁN AI LỚP 6
 * Lưu ý bảo mật: KHÔNG đặt mật khẩu giáo viên ở file này (vì file này công khai trên GitHub).
 * Mật khẩu giáo viên (TEACHER_KEY) chỉ đặt duy nhất bên trong Google Apps Script trên Google Drive của bạn.
 */
window.AI6_CONFIG = {
  // 1. Dán URL Web App Google Apps Script (kết thúc bằng /exec) vào trong dấu ngoặc kép:
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzqeBghw03o0nHwL3VjKmblZB5UiSjYdiLrZAobcsB-YgxTmbEwP4gkfqvtcSJN9quAog/exec",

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
    "Poster A3",
    "Mind map A3",
    "Storyboard 6 khung A3"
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

window.AI6_FILES = (function () {
  const blobCache = new Map();
  const chunkCache = new Map();
  const chunkInflight = new Map();

  const SVG = {
    eye: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    file: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>'
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatBytes(n) {
    const b = Number(n || 0);
    if (!b) return "0 B";
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return Math.round(b / 1024) + " KB";
    return (b / (1024 * 1024)).toFixed(1) + " MB";
  }

  function detectKind(f) {
    const mime = String(f?.type || "").toLowerCase();
    const name = String(f?.name || "").toLowerCase();
    const extMatch = name.match(/\.([a-z0-9]{1,8})$/i);
    let ext = extMatch ? extMatch[1].toUpperCase() : "";
    if (!ext && mime.includes("/")) {
      const sub = mime.split("/")[1].split("+")[0].toUpperCase();
      if (sub.length <= 6) ext = sub;
    }
    if (mime.startsWith("image/") || /\.(jpe?g|png|gif|webp|bmp|svg|heic|heif)$/i.test(name)) {
      return { kind: "image", ext: ext || "ẢNH" };
    }
    if (mime === "application/pdf" || /\.pdf$/i.test(name)) {
      return { kind: "pdf", ext: "PDF" };
    }
    if (mime.startsWith("video/") || /\.(mp4|webm|mov|m4v|avi)$/i.test(name)) {
      return { kind: "video", ext: ext || "VIDEO" };
    }
    if (mime.startsWith("audio/") || /\.(mp3|wav|m4a|ogg|aac)$/i.test(name)) {
      return { kind: "audio", ext: ext || "AUDIO" };
    }
    if (mime.startsWith("text/") || mime === "application/json" || /\.(txt|csv|json|html?|md|rtf)$/i.test(name)) {
      return { kind: "text", ext: ext || "TXT" };
    }
    if (/\.(docx?|odt)$/i.test(name) || mime.includes("word")) return { kind: "doc", ext: ext || "WORD" };
    if (/\.(pptx?|odp)$/i.test(name) || mime.includes("presentation")) return { kind: "slide", ext: ext || "PPT" };
    if (/\.(xlsx?|ods)$/i.test(name) || mime.includes("sheet") || mime.includes("excel")) return { kind: "sheet", ext: ext || "EXCEL" };
    if (/\.(zip|rar|7z|tar|gz)$/i.test(name) || mime.includes("zip") || mime.includes("compressed")) return { kind: "archive", ext: ext || "ZIP" };
    return { kind: "other", ext: ext || "TỆP" };
  }

  function getDriveId(f) {
    if (f?.fileId) return String(f.fileId);
    const u = String(f?.url || "");
    const m = u.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || u.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
    return m ? m[1] : "";
  }

  function dataUrlToBlobUrl(dataUrl) {
    const raw = String(dataUrl || "");
    if (!raw.startsWith("data:")) return raw;
    if (blobCache.has(raw)) return blobCache.get(raw);
    try {
      const comma = raw.indexOf(",");
      if (comma < 0) return raw;
      const header = raw.slice(5, comma);
      const body = raw.slice(comma + 1);
      const mime = header.split(";")[0] || "application/octet-stream";
      const isB64 = header.includes(";base64");
      let bytes;
      if (isB64) {
        const bin = atob(body);
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } else {
        bytes = new TextEncoder().encode(decodeURIComponent(body));
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      blobCache.set(raw, url);
      return url;
    } catch {
      return raw;
    }
  }

  function decodeTextSnippet(dataUrl) {
    try {
      const raw = String(dataUrl || "");
      const comma = raw.indexOf(",");
      if (comma < 0) return "";
      const header = raw.slice(5, comma);
      const body = raw.slice(comma + 1);
      let text = "";
      if (header.includes(";base64")) {
        const bin = atob(body);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
      } else {
        text = decodeURIComponent(body);
      }
      return text.slice(0, 400);
    } catch {
      return "";
    }
  }

  function resolveSources(f) {
    const effectiveDataUrl = f?.dataUrl || (f?.chunkFileId && chunkCache.get(f.chunkFileId)) || "";
    const driveId = getDriveId(f);
    const info = detectKind(f);
    if (effectiveDataUrl) {
      const bUrl = dataUrlToBlobUrl(effectiveDataUrl);
      return {
        hasSource: true,
        viewUrl: bUrl,
        downloadUrl: bUrl,
        thumbUrl: info.kind === "image" ? bUrl : "",
        frameUrl: info.kind === "pdf" ? bUrl : "",
        dataUrl: effectiveDataUrl,
        isExternal: false
      };
    }
    const rawUrl = String(f?.url || "");
    if (driveId) {
      return {
        hasSource: true,
        viewUrl: rawUrl || ("https://drive.google.com/file/d/" + driveId + "/view"),
        downloadUrl: String(f?.downloadUrl || ("https://drive.google.com/uc?export=download&id=" + driveId)),
        thumbUrl: info.kind === "image" ? String(f?.thumbUrl || ("https://drive.google.com/thumbnail?id=" + driveId + "&sz=w1200")) : "",
        frameUrl: "https://drive.google.com/file/d/" + driveId + "/preview",
        dataUrl: "",
        isExternal: true
      };
    }
    if (rawUrl) {
      return {
        hasSource: true,
        viewUrl: rawUrl,
        downloadUrl: String(f?.downloadUrl || rawUrl),
        thumbUrl: info.kind === "image" ? String(f?.thumbUrl || rawUrl) : "",
        frameUrl: info.kind === "pdf" ? rawUrl : "",
        dataUrl: "",
        isExternal: true
      };
    }
    return { hasSource: false, viewUrl: "", downloadUrl: "", thumbUrl: "", frameUrl: "", dataUrl: "", isExternal: false };
  }

  async function fetchChunkedFile(fid) {
    if (!fid) return "";
    if (chunkCache.has(fid)) return chunkCache.get(fid);
    if (chunkInflight.has(fid)) return chunkInflight.get(fid);
    const p = (async () => {
      try {
        const res = await window.AI6_API.getCloud({ action: "file_data", fid });
        const dUrl = String(res?.dataUrl || "");
        if (dUrl) chunkCache.set(fid, dUrl);
        return dUrl;
      } catch {
        return "";
      } finally {
        chunkInflight.delete(fid);
      }
    })();
    chunkInflight.set(fid, p);
    return p;
  }

  function triggerDownload(f) {
    const src = resolveSources(f);
    if (!src.hasSource) return;
    const a = document.createElement("a");
    a.href = src.downloadUrl;
    a.download = f?.name || ("minh-chung." + detectKind(f).ext.toLowerCase());
    if (src.isExternal) {
      a.target = "_blank";
      a.rel = "noopener";
    }
    document.body.append(a);
    a.click();
    a.remove();
  }

  function ensureLightbox() {
    let dlg = document.getElementById("ai6-file-lightbox");
    if (dlg) return dlg;
    dlg = document.createElement("dialog");
    dlg.id = "ai6-file-lightbox";
    dlg.className = "startup-modal no-print";
    dlg.style.width = "min(95vw, 940px)";
    dlg.innerHTML =
      '<div class="modal-head">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
          '<h2>Xem trước tệp đính kèm</h2>' +
          '<span id="ai6-lb-badge" class="tag tag-blue"></span>' +
          '<span id="ai6-lb-size" class="muted" style="font-size:13px;font-weight:700"></span>' +
        '</div>' +
        '<div class="tools" style="gap:8px">' +
          '<button id="ai6-lb-dl" type="button" class="btn sm yellow" title="Tải tệp về máy">' + SVG.download + '<span>Tải về</span></button>' +
          '<form method="dialog"><button class="btn sm line icon-only" type="submit" title="Đóng" aria-label="Đóng">' + SVG.close + '</button></form>' +
        '</div>' +
      '</div>' +
      '<div id="ai6-lb-body" class="ws-lightbox-body"></div>';
    document.body.append(dlg);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    return dlg;
  }

  function openLightbox(f) {
    const src = resolveSources(f);
    if (!src.hasSource) return;
    const info = detectKind(f);
    const dlg = ensureLightbox();
    document.getElementById("ai6-lb-badge").textContent = info.ext;
    document.getElementById("ai6-lb-size").textContent = f?.size ? formatBytes(f.size) : "";
    const dlBtn = document.getElementById("ai6-lb-dl");
    dlBtn.onclick = () => triggerDownload(f);

    const body = document.getElementById("ai6-lb-body");
    if (info.kind === "image" && (src.thumbUrl || src.viewUrl)) {
      body.innerHTML = '<img class="ws-lightbox-img" src="' + esc(src.thumbUrl || src.viewUrl) + '" alt="Xem trước ảnh đính kèm">';
    } else if (info.kind === "video") {
      body.innerHTML = '<video class="ws-lightbox-img" controls autoplay src="' + esc(src.viewUrl) + '"></video>';
    } else if (info.kind === "audio") {
      body.innerHTML = '<audio controls autoplay style="width:min(540px,100%)" src="' + esc(src.viewUrl) + '"></audio>';
    } else if (info.kind === "pdf" && src.frameUrl) {
      body.innerHTML = '<iframe class="ws-lightbox-frame" src="' + esc(src.frameUrl) + '" title="Xem trước PDF"></iframe>';
    } else if (info.kind === "text" && src.dataUrl) {
      body.innerHTML = '<pre style="width:100%;max-height:60vh;overflow:auto;background:#fff;padding:16px;border-radius:10px;white-space:pre-wrap;word-break:break-word;margin:0;font-size:13.5px">' + esc(decodeTextSnippet(src.dataUrl)) + '</pre>';
    } else if (src.isExternal && src.frameUrl) {
      body.innerHTML = '<iframe class="ws-lightbox-frame" src="' + esc(src.frameUrl) + '" title="Xem trước tệp"></iframe>';
    } else {
      body.innerHTML =
        '<div class="ws-file-doc-preview" style="max-width:440px;border-radius:14px;padding:28px 20px">' +
          SVG.file +
          '<strong style="font-size:16px">Định dạng ' + esc(info.ext) + ' (' + esc(formatBytes(f?.size)) + ')</strong>' +
          '<span class="muted">Trình duyệt không hỗ trợ xem trực tiếp định dạng này. Bấm nút <strong>Tải về</strong> ở góc trên để mở trên máy.</span>' +
        '</div>';
    }
    dlg.showModal();
  }

  function renderFileCardHtml(f, idx) {
    const info = detectKind(f);
    const src = resolveSources(f);
    let previewHtml = "";
    if (!src.hasSource && f?.chunkFileId) {
      previewHtml = '<div class="ws-file-missing">Đang tải bản xem trước...</div>';
    } else if (!src.hasSource) {
      previewHtml = '<div class="ws-file-missing">Tệp cũ chưa lưu lên Drive/Sheets (&gt;46 KB trước khi nâng cấp)</div>';
    } else if (info.kind === "image" && (src.thumbUrl || src.viewUrl)) {
      previewHtml = '<img class="ws-file-thumb" data-file-action="view" data-file-idx="' + idx + '" src="' + esc(src.thumbUrl || src.viewUrl) + '" alt="Xem trước ảnh" title="Bấm để phóng to">';
    } else if (info.kind === "video") {
      previewHtml = '<video class="ws-file-thumb" controls preload="metadata" src="' + esc(src.viewUrl) + '"></video>';
    } else if (info.kind === "audio") {
      previewHtml = '<div class="ws-file-audio-box"><span class="muted" style="font-size:12px;font-weight:700">Nghe thử âm thanh</span><audio controls style="width:100%" src="' + esc(src.viewUrl) + '"></audio></div>';
    } else if (info.kind === "pdf" && src.frameUrl) {
      previewHtml = '<iframe class="ws-file-embed" src="' + esc(src.frameUrl) + '" title="Xem trước PDF"></iframe>';
    } else if (info.kind === "text" && src.dataUrl) {
      previewHtml = '<div class="ws-file-text-snippet" data-file-action="view" data-file-idx="' + idx + '" title="Bấm để xem toàn bộ">' + esc(decodeTextSnippet(src.dataUrl) || "(Tệp văn bản)") + '</div>';
    } else if (src.isExternal && src.frameUrl) {
      previewHtml = '<iframe class="ws-file-embed" src="' + esc(src.frameUrl) + '" title="Xem trước tệp"></iframe>';
    } else {
      previewHtml =
        '<div class="ws-file-doc-preview" data-file-action="view" data-file-idx="' + idx + '" title="Bấm để xem / tải">' +
          SVG.file +
          '<span style="font-weight:800;font-size:13px">Xem trước tệp ' + esc(info.ext) + '</span>' +
        '</div>';
    }

    return '<div class="ws-file-card">' +
      '<div class="ws-file-preview">' + previewHtml + '</div>' +
      '<div class="ws-file-row">' +
        '<span class="ws-file-meta">' +
          '<span class="tag tag-blue" style="padding:2px 9px">' + esc(info.ext) + '</span>' +
          (f?.size ? '<small class="muted">' + esc(formatBytes(f.size)) + '</small>' : '') +
        '</span>' +
        '<div class="ws-file-actions">' +
          (src.hasSource ? '<button type="button" class="btn sm blue icon-only no-print" data-file-action="view" data-file-idx="' + idx + '" title="Xem tệp" aria-label="Xem tệp">' + SVG.eye + '</button>' : '') +
          (src.hasSource ? '<button type="button" class="btn sm yellow icon-only no-print" data-file-action="download" data-file-idx="' + idx + '" title="Tải tệp" aria-label="Tải tệp">' + SVG.download + '</button>' : '') +
          '<slot-remove></slot-remove>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderFileList(listEl, files, opts = {}) {
    if (!listEl) return;
    const arr = Array.isArray(files) ? files : [];
    listEl._ai6Files = arr;
    listEl._ai6Opts = opts;
    if (!arr.length) {
      listEl.innerHTML = '<div class="muted" style="font-size:13px">' + esc(opts.emptyText || "Chưa chọn tệp nào.") + '</div>';
      return;
    }

    listEl.innerHTML = arr.map((f, idx) => {
      const remHtml = opts.editable
        ? '<button type="button" class="btn sm coral icon-only no-print" data-remove-file="' + idx + '" title="Xóa tệp" aria-label="Xóa tệp">' + SVG.trash + '</button>'
        : '';
      return renderFileCardHtml(f, idx).replace("<slot-remove></slot-remove>", remHtml);
    }).join("");

    if (!listEl._ai6Bound) {
      listEl._ai6Bound = true;
      listEl.addEventListener("click", (e) => {
        const actEl = e.target.closest("[data-file-action]");
        if (!actEl) return;
        const idx = Number(actEl.dataset.fileIdx);
        const f = (listEl._ai6Files || [])[idx];
        if (!f) return;
        if (actEl.dataset.fileAction === "view") openLightbox(f);
        else if (actEl.dataset.fileAction === "download") triggerDownload(f);
      });
    }

    // Tự động tải dữ liệu các tệp lưu chunk trong Kho_Tep_Minh_Chung nếu có
    arr.forEach((f) => {
      if (f && f.chunkFileId && !f.dataUrl && !chunkCache.has(f.chunkFileId)) {
        fetchChunkedFile(f.chunkFileId).then((dUrl) => {
          if (dUrl && listEl._ai6Files === arr) {
            renderFileList(listEl, arr, opts);
          }
        });
      }
    });
  }

  return { formatBytes, detectKind, resolveSources, renderFileList, openLightbox, triggerDownload };
})();

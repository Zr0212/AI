/**
 * GOOGLE APPS SCRIPT — HỆ THỐNG DỰ ÁN AI LỚP 6 (PHIẾU + QUẢN LÝ LỚP + NHÓM + CHẤM ĐIỂM)
 *
 * Cách cài đặt:
 * 1. Tạo một file Google Sheets mới trên Google Drive.
 * 2. Vào menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Xóa hết nội dung mẫu, dán toàn bộ file này vào và bấm Lưu (Ctrl+S).
 * 4. Đổi TEACHER_KEY bên dưới thành mật khẩu bí mật của riêng Thầy/Cô.
 * 5. Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment):
 *    - Loại: Ứng dụng web (Web app)
 *    - Thực thi với tư cách: Tôi (Me)
 *    - Ai có quyền truy cập: Bất kỳ ai (Anyone)
 * 6. Copy URL kết thúc bằng /exec dán vào du-an-ai-lop-6/assets/config.js (biến SCRIPT_URL).
 */

// BẮT BUỘC ĐỔI mật khẩu bí mật này trực tiếp trên Google Apps Script (không push mật khẩu thật lên GitHub)
const TEACHER_KEY = "gv6ai";

const SHEET_MASTER  = "Tong_Hop_Phieu";
const SHEET_CLASSES = "Quan_Ly_Lop";
const SHEET_GROUPS  = "Quan_Ly_Nhom";
const SHEET_FILES   = "Kho_Tep_Minh_Chung";

const SUB_HEADERS = [
  "Mã nộp",
  "Thời gian nộp",
  "Lớp",
  "Nhóm",
  "Người nộp",
  "Mã phiếu",
  "Tên phiếu",
  "Tên dự án",
  "Trạng thái GV",
  "Điểm GV",
  "Nhận xét GV",
  "Nội dung tóm tắt",
  "Dữ liệu chi tiết (JSON)"
];

const CLASS_HEADERS = ["Mã lớp", "Tên lớp", "GV phụ trách", "Sĩ số", "Ghi chú", "Cập nhật"];
const GROUP_HEADERS = [
  "Mã nhóm", "Lớp", "Tên nhóm", "Tên dự án", "Hình thức",
  "Thành viên", "Nhóm trưởng", "Ghi chú", "Cập nhật",
  "Trạng thái khóa", "Mã thành viên (JSON)", "Chi tiết thành viên (JSON)",
  "Yêu cầu sửa (JSON)", "Thời điểm khóa"
];
const FILE_HEADERS = [
  "Mã tệp", "Thời gian", "Lớp", "Nhóm", "Mã phiếu",
  "Tên tệp", "Loại MIME", "Kích thước", "Phần số", "Tổng phần", "Dữ liệu (Chunk)"
];

function safeCell(v) {
  const s = String(v == null ? "" : v).trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function nowStr() {
  const tz = Session.getScriptTimeZone() || "Asia/Ho_Chi_Minh";
  return Utilities.formatDate(new Date(), tz, "dd/MM/yyyy HH:mm:ss");
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ensureSheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    const rng = sh.getRange(1, 1, 1, headers.length);
    rng.setFontWeight("bold");
    rng.setBackground("#171611");
    rng.setFontColor("#FFFBEF");
    sh.setFrozenRows(1);
  } else if (sh.getLastColumn() < headers.length) {
    const startCol = sh.getLastColumn() + 1;
    const missing = headers.slice(startCol - 1);
    const rng = sh.getRange(1, startCol, 1, missing.length);
    rng.setValues([missing]);
    rng.setFontWeight("bold");
    rng.setBackground("#171611");
    rng.setFontColor("#FFFBEF");
  }
  return sh;
}

function classSheetName(lop) {
  const clean = String(lop || "Khac").replace(/[:\\/?*\[\]]/g, "-").trim();
  return ("Lop_" + (clean || "Khac")).slice(0, 90);
}

function readAllClasses(ss) {
  const sh = ss.getSheetByName(SHEET_CLASSES);
  if (!sh || sh.getLastRow() < 2) return [];
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, CLASS_HEADERS.length).getValues();
  return rows.filter(r => r[0] || r[1]).map(r => ({
    id: String(r[0] || r[1]),
    name: String(r[1] || r[0]),
    teacher: String(r[2] || ""),
    size: Number(r[3] || 0),
    note: String(r[4] || ""),
    updatedAt: String(r[5] || "")
  }));
}

function normalizeClassName(ss, rawLop) {
  const clean = String(rawLop || "").trim();
  if (!clean) return "";
  const classes = readAllClasses(ss);
  const hit = classes.find(c => String(c.name || "").trim().toLowerCase() === clean.toLowerCase());
  if (hit) return String(hit.name).trim();
  return clean.replace(/^6a(\d+)$/i, "6A$1");
}

function parseJsonSafe(raw, fallback) {
  try {
    if (!raw) return fallback;
    return JSON.parse(String(raw));
  } catch (e) {
    return fallback;
  }
}

function readAllGroups(ss) {
  const sh = ss.getSheetByName(SHEET_GROUPS);
  if (!sh || sh.getLastRow() < 2) return [];
  const colCount = Math.min(sh.getLastColumn(), GROUP_HEADERS.length);
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, colCount).getValues();
  return rows.filter(r => r[0] || r[2]).map(r => {
    const memberIds = parseJsonSafe(r[10], []);
    const membersDetail = parseJsonSafe(r[11], []);
    const editRequest = parseJsonSafe(r[12], null);
    const leaderObj = Array.isArray(membersDetail) ? membersDetail.find(m => m && m.role === "Nhóm trưởng") : null;
    const lockRaw = String(r[9] || "").trim().toUpperCase();
    return {
      id: String(r[0] || ""),
      lop: String(r[1] || ""),
      name: String(r[2] || ""),
      project: String(r[3] || ""),
      format: String(r[4] || ""),
      members: String(r[5] || ""),
      leader: String(r[6] || ""),
      note: String(r[7] || ""),
      updatedAt: String(r[8] || ""),
      locked: lockRaw === "LOCKED" || lockRaw === "TRUE",
      memberIds: Array.isArray(memberIds) ? memberIds : [],
      membersDetail: Array.isArray(membersDetail) ? membersDetail : [],
      leaderId: leaderObj ? String(leaderObj.id || "") : (Array.isArray(memberIds) && memberIds[0] ? String(memberIds[0]) : ""),
      editRequest: editRequest,
      lockedAt: String(r[13] || "")
    };
  });
}

function readSubmissionSummaryIndex(ss) {
  const sh = ss.getSheetByName(SHEET_MASTER);
  if (!sh || sh.getLastRow() < 2) return [];
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 10).getValues();
  const map = {};
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const lop = String(r[2] || "").trim();
    const nhom = String(r[3] || "").trim();
    const maPhieu = String(r[5] || "").trim().toUpperCase();
    if (!lop || !nhom || !maPhieu) continue;
    const key = lop.toLowerCase() + "||" + nhom.toLowerCase() + "||" + maPhieu;
    const prev = map[key];
    map[key] = {
      lop: lop,
      nhom: nhom,
      maPhieu: maPhieu,
      tenDuAn: String(r[7] || (prev && prev.tenDuAn) || ""),
      gvStatus: String(r[8] || "Chưa chấm"),
      gvScore: String(r[9] || ""),
      timestamp: String(r[1] || ""),
      count: prev ? prev.count + 1 : 1
    };
  }
  return Object.keys(map).map(k => map[k]);
}

function readGroupSubmissions(ss, filterLop, filterNhom, filterPhieu) {
  const sh = ss.getSheetByName(SHEET_MASTER);
  if (!sh || sh.getLastRow() < 2) return [];
  const fLop = String(filterLop || "").trim().toLowerCase();
  const fNhom = String(filterNhom || "").trim().toLowerCase();
  const fPhieu = String(filterPhieu || "").trim().toUpperCase();
  if (!fLop || !fNhom) return [];

  const metaRows = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues();
  const out = [];
  for (let i = metaRows.length - 1; i >= 0; i--) {
    const m = metaRows[i];
    if (String(m[2] || "").trim().toLowerCase() !== fLop) continue;
    if (String(m[3] || "").trim().toLowerCase() !== fNhom) continue;
    const maPhieu = String(m[5] || "").trim().toUpperCase();
    if (fPhieu && maPhieu !== fPhieu) continue;

    const r = sh.getRange(i + 2, 1, 1, SUB_HEADERS.length).getValues()[0];
    let fields = [];
    try { fields = JSON.parse(String(r[12] || "[]")); } catch (e) { fields = []; }
    out.push({
      id: String(r[0] || ""),
      timestamp: String(r[1] || ""),
      lop: String(r[2] || ""),
      nhom: String(r[3] || ""),
      nguoiNop: String(r[4] || ""),
      maPhieu: maPhieu,
      tenPhieu: String(r[6] || ""),
      tenDuAn: String(r[7] || ""),
      gvStatus: String(r[8] || "Chưa chấm"),
      gvScore: String(r[9] || ""),
      gvComment: String(r[10] || ""),
      tomTat: String(r[11] || ""),
      fields: fields
    });
  }
  return out;
}

function readAllSubmissions(ss, filterLop, filterPhieu) {
  const sh = ss.getSheetByName(SHEET_MASTER);
  if (!sh || sh.getLastRow() < 2) return [];
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, SUB_HEADERS.length).getValues();
  const fLop = String(filterLop || "").trim().toLowerCase();
  const fPhieu = String(filterPhieu || "").trim().toUpperCase();
  const out = [];

  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const lop = String(r[2] || "");
    const maPhieu = String(r[5] || "");
    if (fLop && lop.toLowerCase() !== fLop) continue;
    if (fPhieu && maPhieu.toUpperCase() !== fPhieu) continue;

    let fields = [];
    try { fields = JSON.parse(String(r[12] || "[]")); } catch (e) { fields = []; }

    out.push({
      id: String(r[0] || ""),
      timestamp: String(r[1] || ""),
      lop: lop,
      nhom: String(r[3] || ""),
      nguoiNop: String(r[4] || ""),
      maPhieu: maPhieu,
      tenPhieu: String(r[6] || ""),
      tenDuAn: String(r[7] || ""),
      gvStatus: String(r[8] || "Chưa chấm"),
      gvScore: String(r[9] || ""),
      gvComment: String(r[10] || ""),
      tomTat: String(r[11] || ""),
      fields: fields
    });
  }
  return out;
}

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = p.action || "ping";
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === "ping") {
      return jsonOut({ ok: true, message: "Hệ thống Dự án AI lớp 6 đang hoạt động." });
    }

    // Công khai cho trang học sinh tải danh sách lớp & tên nhóm hiện có (bao gồm trạng thái khóa P8.1)
    if (action === "public_meta") {
      const classes = readAllClasses(ss).map(c => ({ id: c.id, name: c.name }));
      const groups = readAllGroups(ss).map(g => ({
        id: g.id,
        lop: g.lop,
        name: g.name,
        project: g.project,
        leader: g.leader,
        leaderId: g.leaderId,
        members: g.members,
        memberIds: g.memberIds,
        membersDetail: g.membersDetail,
        locked: g.locked,
        lockedAt: g.lockedAt,
        editRequest: g.editRequest
      }));
      const submissionIndex = readSubmissionSummaryIndex(ss);
      return jsonOut({ ok: true, classes: classes, groups: groups, submissionIndex: submissionIndex });
    }

    // Học sinh tải các phiếu đã nộp của đúng Lớp & Nhóm để hiển thị / nạp lại dữ liệu khi bấm lại phiếu
    if (action === "group_submissions") {
      const lop = String(p.lop || "").trim();
      const nhom = String(p.nhom || "").trim();
      const maPhieu = String(p.maPhieu || "").trim();
      if (!lop || !nhom) {
        return jsonOut({ ok: false, error: "Thiếu thông tin Lớp hoặc Nhóm." });
      }
      return jsonOut({
        ok: true,
        items: readGroupSubmissions(ss, lop, nhom, maPhieu)
      });
    }

    // Tải lại tệp minh chứng được lưu theo từng phần trong Kho_Tep_Minh_Chung (khi chưa dùng Drive)
    if (action === "file_data") {
      const fid = String(p.fid || "").trim();
      if (!fid) return jsonOut({ ok: false, error: "Thiếu mã tệp (fid)." });
      const fileRes = readChunkedFileFromSheet(ss, fid);
      if (!fileRes) return jsonOut({ ok: false, error: "Không tìm thấy tệp minh chứng." });
      return jsonOut({ ok: true, id: fid, name: fileRes.name, type: fileRes.type, size: fileRes.size, dataUrl: fileRes.dataUrl });
    }

    // Các thao tác giáo viên đều yêu cầu TEACHER_KEY
    if (String(p.key || "") !== TEACHER_KEY) {
      return jsonOut({ ok: false, error: "Sai mã giáo viên (TEACHER_KEY)." });
    }

    if (action === "admin_all") {
      return jsonOut({
        ok: true,
        classes: readAllClasses(ss),
        groups: readAllGroups(ss),
        submissions: readAllSubmissions(ss, p.lop, p.maPhieu)
      });
    }

    if (action === "list") {
      return jsonOut({
        ok: true,
        items: readAllSubmissions(ss, p.lop, p.maPhieu)
      });
    }

    return jsonOut({ ok: false, error: "Action không hợp lệ." });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function saveChunkedFileToSheet(ss, fileObj, lop, nhom, maPhieu, idxHint) {
  if (!ss || !fileObj || !fileObj.dataUrl) return null;
  const sh = ensureSheet(ss, SHEET_FILES, FILE_HEADERS);
  const raw = String(fileObj.dataUrl);
  const chunkSize = 45000;
  const total = Math.max(1, Math.ceil(raw.length / chunkSize));
  const fid = "F-" + Date.now() + "-" + String(idxHint || 0) + "-" + Math.floor(Math.random() * 1000);
  const ts = nowStr();
  const rows = [];
  for (let i = 0; i < total; i++) {
    rows.push([
      fid, ts, safeCell(lop), safeCell(nhom), safeCell(maPhieu),
      safeCell(fileObj.name || "minh-chung"),
      safeCell(fileObj.type || "application/octet-stream"),
      Number(fileObj.size || 0),
      i + 1,
      total,
      raw.slice(i * chunkSize, (i + 1) * chunkSize)
    ]);
  }
  const startRow = sh.getLastRow() + 1;
  sh.getRange(startRow, 1, rows.length, FILE_HEADERS.length).setValues(rows);
  return {
    name: fileObj.name,
    type: fileObj.type || "application/octet-stream",
    size: fileObj.size || 0,
    chunkFileId: fid
  };
}

function readChunkedFileFromSheet(ss, fid) {
  const sh = ss.getSheetByName(SHEET_FILES);
  if (!sh || sh.getLastRow() < 2) return null;
  const lastRow = sh.getLastRow();
  const ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
  const parts = [];
  let meta = null;
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || "") !== fid) continue;
    const r = sh.getRange(i + 2, 1, 1, FILE_HEADERS.length).getValues()[0];
    if (!meta) {
      meta = {
        name: String(r[5] || "minh-chung"),
        type: String(r[6] || "application/octet-stream"),
        size: Number(r[7] || 0)
      };
    }
    parts.push({ idx: Number(r[8] || 1), chunk: String(r[10] || "") });
  }
  if (!parts.length) return null;
  parts.sort((a, b) => a.idx - b.idx);
  return {
    name: meta.name,
    type: meta.type,
    size: meta.size,
    dataUrl: parts.map(p => p.chunk).join("")
  };
}

function saveUploadedFilesToDrive(fieldsArr, lop, nhom, maPhieu, ss) {
  if (!Array.isArray(fieldsArr)) return fieldsArr;
  let folder = null;
  function getFolder() {
    if (folder) return folder;
    const fname = "Du_An_AI_Lop_6_Minh_Chung";
    const it = DriveApp.getFoldersByName(fname);
    folder = it.hasNext() ? it.next() : DriveApp.createFolder(fname);
    return folder;
  }

  return fieldsArr.map((f, fIdx) => {
    if (!f || f.type !== "files" || !Array.isArray(f.value)) return f;
    const nextFiles = f.value.map((fileObj, iIdx) => {
      if (!fileObj || !fileObj.dataUrl || String(fileObj.dataUrl).indexOf("data:") !== 0) return fileObj;
      try {
        const m = String(fileObj.dataUrl).match(/^data:([^;]+);base64,(.+)$/);
        if (m) {
          const mime = m[1] || fileObj.type || "application/octet-stream";
          const bytes = Utilities.base64Decode(m[2]);
          const prefix = (lop + "_" + nhom + "_" + maPhieu + "_").replace(/[^a-zA-Z0-9_-]/g, "");
          const blob = Utilities.newBlob(bytes, mime, prefix + (fileObj.name || "minh-chung"));
          const saved = getFolder().createFile(blob);
          try { saved.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
          const fid = saved.getId();
          return {
            name: fileObj.name,
            type: mime,
            size: fileObj.size || bytes.length,
            fileId: fid,
            url: saved.getUrl(),
            downloadUrl: "https://drive.google.com/uc?export=download&id=" + fid,
            thumbUrl: mime.indexOf("image/") === 0 ? ("https://drive.google.com/thumbnail?id=" + fid + "&sz=w1200") : ""
          };
        }
      } catch (err) {
        // Nếu chưa cấp quyền DriveApp: lưu dự phòng theo từng phần vào sheet Kho_Tep_Minh_Chung để không mất dữ liệu
        if (ss && String(fileObj.dataUrl).length > 32000) {
          try {
            const chunked = saveChunkedFileToSheet(ss, fileObj, lop, nhom, maPhieu, fIdx + "_" + iIdx);
            if (chunked) return chunked;
          } catch (e2) {}
        }
      }
      return fileObj;
    });
    return { index: f.index, type: "files", label: f.label, value: nextFiles };
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut({ ok: false, error: "Không có dữ liệu gửi lên." });
    }
    const data = JSON.parse(e.postData.contents);
    const action = data.action || "submit_worksheet";
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. HỌC SINH NỘP PHIẾU (không cần mã GV)
    if (action === "submit_worksheet") {
      const lop = normalizeClassName(ss, data.lop);
      const nhom = String(data.nhom || "").trim();
      const nguoiNop = String(data.nguoiNop || "").trim();
      const maPhieu = String(data.maPhieu || "").trim().toUpperCase();
      const tenPhieu = String(data.tenPhieu || "").trim();
      const tenDuAn = String(data.tenDuAn || "").trim();
      let tomTat = String(data.tomTat || "").trim();
      let fieldsArr = Array.isArray(data.fields) ? data.fields : [];

      if (!lop || !maPhieu) {
        return jsonOut({ ok: false, error: "Thiếu thông tin Lớp hoặc Mã phiếu." });
      }

      fieldsArr = saveUploadedFilesToDrive(fieldsArr, lop, nhom, maPhieu, ss);
      let fieldsJson = typeof data.fields === "string" ? data.fields : JSON.stringify(fieldsArr);
      // Bảo vệ giới hạn 50.000 ký tự / ô của Google Sheets: chuyển các dataUrl còn lại sang Kho_Tep_Minh_Chung
      if (fieldsJson.length > 46000) {
        fieldsArr = fieldsArr.map((f, fIdx) => {
          if (!f || f.type !== "files" || !Array.isArray(f.value)) return f;
          return {
            index: f.index, type: "files", label: f.label,
            value: f.value.map((x, iIdx) => {
              if (x && x.dataUrl) {
                try {
                  const chunked = saveChunkedFileToSheet(ss, x, lop, nhom, maPhieu, fIdx + "_" + iIdx);
                  if (chunked) return chunked;
                } catch (e3) {}
              }
              return { name: x.name, type: x.type, size: x.size, fileId: x.fileId || "", chunkFileId: x.chunkFileId || "", url: x.url || "", downloadUrl: x.downloadUrl || "", thumbUrl: x.thumbUrl || "" };
            })
          };
        });
        fieldsJson = JSON.stringify(fieldsArr);
      }
      if (tomTat.length > 46000) tomTat = tomTat.slice(0, 46000);

      const tz = Session.getScriptTimeZone() || "Asia/Ho_Chi_Minh";
      const now = new Date();
      const timeStr = Utilities.formatDate(now, tz, "dd/MM/yyyy HH:mm:ss");
      const submitId = maPhieu + "-" + lop.replace(/[^a-zA-Z0-9]/g, "") + "-" + Utilities.formatDate(now, tz, "MMddHHmmss");

      const row = [
        submitId,
        timeStr,
        safeCell(lop),
        safeCell(nhom),
        safeCell(nguoiNop),
        safeCell(maPhieu),
        safeCell(tenPhieu),
        safeCell(tenDuAn),
        "Chưa chấm",
        "",
        "",
        safeCell(tomTat),
        fieldsJson
      ];

      const master = ensureSheet(ss, SHEET_MASTER, SUB_HEADERS);
      master.appendRow(row);
      master.getRange(master.getLastRow(), 12).setWrap(true);

      const clsSh = ensureSheet(ss, classSheetName(lop), SUB_HEADERS);
      clsSh.appendRow(row);
      clsSh.getRange(clsSh.getLastRow(), 12).setWrap(true);

      return jsonOut({ ok: true, id: submitId, timestamp: timeStr, sheet: clsSh.getName() });
    }

    // 1B. HỌC SINH CHỐT & KHÓA DANH SÁCH NHÓM P8.1 (5–6 HS, KHÔNG CHO SỬA SAU KHI KHÓA)
    if (action === "submit_p81_group") {
      const lop = normalizeClassName(ss, data.lop);
      const nhom = String(data.nhom || "").trim();
      const nguoiNop = String(data.nguoiNop || data.leader || "").trim();
      const memberIds = Array.isArray(data.memberIds) ? data.memberIds.map(String).filter(Boolean) : [];
      const membersDetail = Array.isArray(data.membersDetail) ? data.membersDetail : [];
      const members = String(data.members || "").trim();
      const leader = String(data.leader || "").trim();
      const tenPhieu = String(data.tenPhieu || "P8.1 · Danh sách nhóm (5–6 thành viên)").trim();
      const tomTat = String(data.tomTat || "").trim();
      const fieldsJson = typeof data.fields === "string" ? data.fields : JSON.stringify(data.fields || []);

      if (!lop || !nhom) {
        return jsonOut({ ok: false, error: "Thiếu thông tin Lớp hoặc Nhóm." });
      }
      const maxGroups = lop.toUpperCase() === "6A9" ? 9 : 8;
      const gNumMatch = nhom.match(/^Nhóm\s*(\d+)$/i);
      if (gNumMatch && (Number(gNumMatch[1]) < 1 || Number(gNumMatch[1]) > maxGroups)) {
        return jsonOut({ ok: false, error: "Lớp " + lop + " chỉ có tối đa " + maxGroups + " nhóm (Nhóm 1–" + maxGroups + ")." });
      }
      if (memberIds.length < 5 || memberIds.length > 6) {
        return jsonOut({ ok: false, error: "Mỗi nhóm phải có đúng 5 đến 6 thành viên." });
      }

      const shGrp = ensureSheet(ss, SHEET_GROUPS, GROUP_HEADERS);
      const existingGroups = readAllGroups(ss);
      const matchIdx = existingGroups.findIndex(g =>
        g.lop.toLowerCase() === lop.toLowerCase() && g.name.toLowerCase() === nhom.toLowerCase()
      );

      if (matchIdx >= 0 && existingGroups[matchIdx].locked) {
        return jsonOut({ ok: false, error: "Nhóm này đã được chốt và khóa. Hãy gửi yêu cầu để Giáo viên mở khóa hoặc sửa giúp." });
      }

      // Kiểm tra thành viên trùng với nhóm đã khóa khác trong cùng lớp
      const takenSet = {};
      existingGroups.forEach((g, idx) => {
        if (idx === matchIdx) return;
        if (g.lop.toLowerCase() !== lop.toLowerCase()) return;
        if (!g.locked) return;
        (g.memberIds || []).forEach(sid => { takenSet[String(sid)] = g.name; });
      });
      for (let i = 0; i < memberIds.length; i++) {
        if (takenSet[memberIds[i]]) {
          return jsonOut({ ok: false, error: "Có học sinh đã thuộc " + takenSet[memberIds[i]] + ". Hãy tải lại danh sách." });
        }
      }

      const tz = Session.getScriptTimeZone() || "Asia/Ho_Chi_Minh";
      const now = new Date();
      const timeStr = Utilities.formatDate(now, tz, "dd/MM/yyyy HH:mm:ss");
      const submitId = "P81-" + lop.replace(/[^a-zA-Z0-9]/g, "") + "-" + Utilities.formatDate(now, tz, "MMddHHmmss");
      const prev = matchIdx >= 0 ? existingGroups[matchIdx] : {};
      const grpId = prev.id || ("G-" + lop.replace(/[^a-zA-Z0-9]/g, "") + "-" + Date.now());

      const grpRow = [
        safeCell(grpId),
        safeCell(lop),
        safeCell(nhom),
        safeCell(prev.project || ""),
        safeCell(prev.format || ""),
        safeCell(members),
        safeCell(leader),
        safeCell(prev.note || ""),
        timeStr,
        "LOCKED",
        JSON.stringify(memberIds),
        JSON.stringify(membersDetail),
        "",
        timeStr
      ];

      if (matchIdx >= 0) {
        shGrp.getRange(matchIdx + 2, 1, 1, GROUP_HEADERS.length).setValues([grpRow]);
      } else {
        shGrp.appendRow(grpRow);
      }

      // Lưu bản nộp P8.1 vào Tong_Hop_Phieu và sheet riêng của lớp
      const subRow = [
        submitId,
        timeStr,
        safeCell(lop),
        safeCell(nhom),
        safeCell(nguoiNop),
        "P8.1",
        safeCell(tenPhieu),
        safeCell(prev.project || ""),
        "Chưa chấm",
        "",
        "",
        safeCell(tomTat),
        fieldsJson
      ];
      const master = ensureSheet(ss, SHEET_MASTER, SUB_HEADERS);
      master.appendRow(subRow);
      master.getRange(master.getLastRow(), 12).setWrap(true);

      const clsSh = ensureSheet(ss, classSheetName(lop), SUB_HEADERS);
      clsSh.appendRow(subRow);
      clsSh.getRange(clsSh.getLastRow(), 12).setWrap(true);

      return jsonOut({ ok: true, id: submitId, timestamp: timeStr, sheet: clsSh.getName(), groups: readAllGroups(ss) });
    }

    // 1C. HỌC SINH GỬI YÊU CẦU GIÁO VIÊN SỬA NHÓM ĐÃ KHÓA
    if (action === "request_group_edit") {
      const lop = normalizeClassName(ss, data.lop);
      const nhom = String(data.nhom || "").trim();
      const requester = String(data.requester || "").trim();
      const reason = String(data.reason || "").trim();
      if (!lop || !nhom || !reason) {
        return jsonOut({ ok: false, error: "Thiếu Lớp, Nhóm hoặc Lí do yêu cầu sửa." });
      }

      const shGrp = ensureSheet(ss, SHEET_GROUPS, GROUP_HEADERS);
      const existingGroups = readAllGroups(ss);
      const matchIdx = existingGroups.findIndex(g =>
        g.lop.toLowerCase() === lop.toLowerCase() && g.name.toLowerCase() === nhom.toLowerCase()
      );
      if (matchIdx < 0) {
        return jsonOut({ ok: false, error: "Không tìm thấy nhóm để gửi yêu cầu sửa." });
      }
      const reqObj = {
        requester: requester,
        reason: reason,
        requestedAt: nowStr(),
        status: "Chờ GV xử lí"
      };
      shGrp.getRange(matchIdx + 2, 13).setValue(JSON.stringify(reqObj));
      return jsonOut({ ok: true, groups: readAllGroups(ss) });
    }

    // CÁC THAO TÁC QUẢN TRỊ DƯỚI ĐÂY ĐỀU YÊU CẦU MÃ GIÁO VIÊN
    if (String(data.key || "") !== TEACHER_KEY) {
      return jsonOut({ ok: false, error: "Sai mã giáo viên (TEACHER_KEY)." });
    }

    // 2. LƯU / CẬP NHẬT LỚP HỌC
    if (action === "upsert_class") {
      const sh = ensureSheet(ss, SHEET_CLASSES, CLASS_HEADERS);
      const name = String(data.name || "").trim();
      if (!name) return jsonOut({ ok: false, error: "Tên lớp không được để trống." });
      const id = String(data.id || name).trim();
      const rowData = [
        safeCell(id),
        safeCell(name),
        safeCell(data.teacher || ""),
        Number(data.size || 0),
        safeCell(data.note || ""),
        nowStr()
      ];

      let updated = false;
      if (sh.getLastRow() >= 2) {
        const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]).toLowerCase() === id.toLowerCase()) {
            sh.getRange(i + 2, 1, 1, CLASS_HEADERS.length).setValues([rowData]);
            updated = true;
            break;
          }
        }
      }
      if (!updated) sh.appendRow(rowData);
      return jsonOut({ ok: true, classes: readAllClasses(ss) });
    }

    // 3. XÓA LỚP HỌC
    if (action === "delete_class") {
      const sh = ss.getSheetByName(SHEET_CLASSES);
      const id = String(data.id || "").trim().toLowerCase();
      if (sh && sh.getLastRow() >= 2) {
        const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
        for (let i = ids.length - 1; i >= 0; i--) {
          if (String(ids[i][0]).toLowerCase() === id) {
            sh.deleteRow(i + 2);
          }
        }
      }
      return jsonOut({ ok: true, classes: readAllClasses(ss) });
    }

    // 4. LƯU / CẬP NHẬT NHÓM (GIÁO VIÊN)
    if (action === "upsert_group") {
      const sh = ensureSheet(ss, SHEET_GROUPS, GROUP_HEADERS);
      const lop = String(data.lop || "").trim();
      const name = String(data.name || "").trim();
      if (!lop || !name) return jsonOut({ ok: false, error: "Thiếu Lớp hoặc Tên nhóm." });
      const id = String(data.id || ("G-" + Date.now())).trim();
      const existingGroups = readAllGroups(ss);
      const prev = existingGroups.find(g => g.id === id) || {};
      const locked = data.locked !== undefined ? Boolean(data.locked) : Boolean(prev.locked);
      const memberIds = Array.isArray(data.memberIds) ? data.memberIds : (prev.memberIds || []);
      const membersDetail = Array.isArray(data.membersDetail) ? data.membersDetail : (prev.membersDetail || []);
      const editRequest = data.editRequest !== undefined ? data.editRequest : null;
      const lockedAt = data.lockedAt !== undefined ? String(data.lockedAt || "") : (locked ? (prev.lockedAt || nowStr()) : "");

      const rowData = [
        safeCell(id),
        safeCell(lop),
        safeCell(name),
        safeCell(data.project || ""),
        safeCell(data.format || ""),
        safeCell(data.members || ""),
        safeCell(data.leader || ""),
        safeCell(data.note || ""),
        nowStr(),
        locked ? "LOCKED" : "OPEN",
        JSON.stringify(memberIds),
        JSON.stringify(membersDetail),
        editRequest ? JSON.stringify(editRequest) : "",
        lockedAt
      ];

      let updated = false;
      if (sh.getLastRow() >= 2) {
        const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]) === id) {
            sh.getRange(i + 2, 1, 1, GROUP_HEADERS.length).setValues([rowData]);
            updated = true;
            break;
          }
        }
      }
      if (!updated) sh.appendRow(rowData);
      return jsonOut({ ok: true, groups: readAllGroups(ss) });
    }

    // 4B. GIÁO VIÊN MỞ KHÓA HOẶC KHÓA LẠI NHÓM P8.1
    if (action === "unlock_group") {
      const sh = ensureSheet(ss, SHEET_GROUPS, GROUP_HEADERS);
      const id = String(data.id || "").trim();
      const locked = Boolean(data.locked);
      if (!id) return jsonOut({ ok: false, error: "Thiếu mã nhóm." });
      if (sh.getLastRow() >= 2) {
        const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]) === id) {
            sh.getRange(i + 2, 9).setValue(nowStr());
            sh.getRange(i + 2, 10).setValue(locked ? "LOCKED" : "OPEN");
            sh.getRange(i + 2, 13).setValue("");
            if (locked) sh.getRange(i + 2, 14).setValue(nowStr());
            break;
          }
        }
      }
      return jsonOut({ ok: true, groups: readAllGroups(ss) });
    }

    // 5. XÓA NHÓM
    if (action === "delete_group") {
      const sh = ss.getSheetByName(SHEET_GROUPS);
      const id = String(data.id || "").trim();
      if (sh && sh.getLastRow() >= 2) {
        const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
        for (let i = ids.length - 1; i >= 0; i--) {
          if (String(ids[i][0]) === id) {
            sh.deleteRow(i + 2);
          }
        }
      }
      return jsonOut({ ok: true, groups: readAllGroups(ss) });
    }

    // 6. GIÁO VIÊN CHẤM ĐIỂM & NHẬN XÉT PHIẾU ĐÃ NỘP
    if (action === "grade_submission") {
      const subId = String(data.id || "").trim();
      const gvStatus = safeCell(data.gvStatus || "Đạt mốc");
      const rawScore = String(data.gvScore || "").trim().replace(/^'+/, "");
      const gvScore = /^\d+(?:[.,]\d+)?\/\d+$/.test(rawScore) ? "'" + rawScore : safeCell(rawScore);
      const gvComment = safeCell(data.gvComment || "");
      if (!subId) return jsonOut({ ok: false, error: "Thiếu mã phiếu nộp." });

      let targetLop = "";
      const master = ss.getSheetByName(SHEET_MASTER);
      if (master && master.getLastRow() >= 2) {
        const ids = master.getRange(2, 1, master.getLastRow() - 1, 3).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]) === subId) {
            master.getRange(i + 2, 9, 1, 3).setValues([[gvStatus, gvScore, gvComment]]);
            targetLop = String(ids[i][2] || "");
            break;
          }
        }
      }

      if (targetLop) {
        const clsSh = ss.getSheetByName(classSheetName(targetLop));
        if (clsSh && clsSh.getLastRow() >= 2) {
          const cids = clsSh.getRange(2, 1, clsSh.getLastRow() - 1, 1).getValues();
          for (let i = 0; i < cids.length; i++) {
            if (String(cids[i][0]) === subId) {
              clsSh.getRange(i + 2, 9, 1, 3).setValues([[gvStatus, gvScore, gvComment]]);
              break;
            }
          }
        }
      }

      return jsonOut({ ok: true, id: subId, gvStatus: gvStatus, gvScore: gvScore, gvComment: gvComment });
    }

    return jsonOut({ ok: false, error: "Action không hợp lệ: " + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

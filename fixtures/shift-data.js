const { accountForRole } = require('../environments/staging/accounts');

// Dữ liệu cho bộ test module Xếp ca (SHIFT / SXCC) trên staging, org THL (docs/SHIFT/xep-ca.md).
// Bộ P1 chỉ đọc: không tạo dữ liệu. Nếu sau này có case ghi, dữ liệu tạo mới phải có tiền tố AITEST và hậu tố RUN.

// App Xếp ca chạy ở hr.zuizui.io; ic.zuizui.io không phục vụ route /shift (trang trắng, không gọi API shift_arrange).
const SHIFT_BASE_URL = (process.env.SHIFT_BASE_URL || 'https://hr.zuizui.io').replace(/\/$/, '');

function runStamp(date = new Date()) {
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}`;
}
const RUN = process.env.SHIFT_RUN || runStamp();
process.env.SHIFT_RUN = RUN;

const DEPTS = Object.freeze({
  aitest: { id: 14208, name: 'DP-AITEST-1' },
  qc: { id: 13533, name: 'HRW_QC' },
});

// Tài khoản theo vai trò: Admin = role `default`; QLĐV và NV CHỈ lấy từ key riêng
// ZUIZUI_SHIFT_MANAGER_USERNAME/PASSWORD và ZUIZUI_SHIFT_EMPLOYEE_USERNAME/PASSWORD trong .env.zuizui.local.
// Không dùng ZUIZUI_AITEST_* thay thế (key đó đang khai nhiều lần). Thiếu key thì test của vai trò đó tự skip.
function shiftAccount(role) {
  if (role === 'admin') return accountForRole('default');
  if (role !== 'manager' && role !== 'employee') throw new Error(`Vai trò SHIFT không hợp lệ: ${role}`);
  return accountForRole(`shift_${role}`);
}

// Tên hiển thị đã biết của các mã NV test (không chứa mật khẩu). HRW00960 không dùng được (sai mật khẩu).
const KNOWN_NAMES = Object.freeze({
  HRW00945: 'Nguyễn Văn AI Minh',
  HRW00946: 'Nguyễn Văn AI Hà',
  HRW00959: 'Nguyễn Văn AI NV-A',
});

// Mã NV lấy theo tài khoản trong env (owner chọn), không hard-code. name = null nếu chưa biết tên.
function person(role, fallbackCode) {
  const code = String((shiftAccount(role) || {}).username || fallbackCode).toUpperCase();
  return Object.freeze({ code, name: KNOWN_NAMES[code] || null, dept: DEPTS.aitest });
}

const PEOPLE = Object.freeze({
  manager: person('manager', 'HRW00945'),
  employee: person('employee', 'HRW00946'),
});

// Request POST/PUT/DELETE được phép khi chạy chế độ chỉ đọc (đã xác minh là truy vấn đọc hoặc request nền của app).
const READ_ONLY_ALLOWLIST = Object.freeze([
  /\/im_hub\/hubs\/notify\/negotiate/,
  /\/ta_api\/receivefeedback\/checkseen\/add/,
  /\/hr_api\/me\/signovertime\/getconfig/,
  /\/hr_api\/department\/listbycondition/,
  /\/hr_api\/shift_arrange\/resgister_shift\/get/,
]);

module.exports = { SHIFT_BASE_URL, RUN, DEPTS, PEOPLE, shiftAccount, READ_ONLY_ALLOWLIST };

/**
 * Định dạng số tiền sang VNĐ (ví dụ: 135000 -> "135.000đ")
 */
export function formatVND(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safeAmount.toLocaleString('vi-VN')}đ`;
}

/**
 * Chuẩn hóa số điện thoại Việt Nam để đếm chính xác số lượt mua của cùng một khách hàng.
 * Ví dụ: "+84 901 234 567" hoặc "0901-234-567" -> "0901234567"
 */
export function normalizePhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length >= 11) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

/**
 * Kiểm tra số điện thoại hợp lệ (9 - 11 chữ số sau chuẩn hóa, thường bắt đầu bằng 0)
 */
export function isValidVietnamesePhone(rawPhone: string): boolean {
  const normalized = normalizePhone(rawPhone);
  return /^0\d{8,10}$/.test(normalized);
}

/**
 * Tạo mã đơn hàng ngắn gọn dễ đọc cho shop & khách (ví dụ: AF261201-4821)
 */
export function generateOrderCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `AF${yy}${mm}${dd}-${randomSuffix}`;
}

/**
 * Định dạng ngày giờ kiểu Việt Nam
 */
export function formatDateTimeVN(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

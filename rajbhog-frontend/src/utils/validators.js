// Shared client-side validation helpers for all RAJBHOG forms (Public, Customer, Admin, Delivery Boy)

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const TEN_DIGIT_PHONE_REGEX = /^\d{10}$/;
export const PINCODE_REGEX = /^\d{6}$/;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const COUPON_CODE_REGEX = /^[A-Z0-9_-]{3,32}$/;
export const OTP_6_REGEX = /^\d{6}$/;
export const OTP_4_REGEX = /^\d{4}$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const BANK_ACCOUNT_REGEX = /^\d{9,18}$/;
export const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/;
export const VEHICLE_NUMBER_REGEX = /^[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{0,3}[\s-]?\d{1,4}$/i;
export const DRIVING_LICENSE_REGEX = /^[A-Z]{2}[\s-]?\d{2}[\s-]?\d{4}[\s-]?\d{7}$|^[A-Z0-9\s-]{8,20}$/i;
export const URL_REGEX = /^https?:\/\/.+/i;

export const normalizePhone = (value = "") => String(value).replace(/\D/g, "");

export function validateRequired(value, label = "This field") {
  if (value === null || value === undefined || String(value).trim() === "") {
    return `${label} is required`;
  }
  return "";
}

export function validateText(
  value,
  { label = "This field", required = false, min = 0, max = 0 } = {}
) {
  const s = String(value ?? "").trim();
  if (!s) return required ? `${label} is required` : "";
  if (min > 0 && s.length < min) return `${label} must be at least ${min} characters`;
  if (max > 0 && s.length > max) return `${label} must be at most ${max} characters`;
  return "";
}

export function validateName(value, { label = "Full name", required = true, min = 2, max = 80 } = {}) {
  const s = String(value ?? "").trim();
  if (!s) return required ? `${label} is required` : "";
  if (s.length < min) return `${label} must be at least ${min} characters`;
  if (s.length > max) return `${label} must be at most ${max} characters`;
  if (!/\p{L}/u.test(s)) return `Enter a valid ${label.toLowerCase()}`;
  return "";
}

export function validateEmail(value, { label = "Email address", required = true } = {}) {
  const s = String(value ?? "").trim();
  if (!s) return required ? `${label} is required` : "";
  if (!EMAIL_REGEX.test(s)) return `Enter a valid ${label.toLowerCase()}`;
  return "";
}

export function validatePhone(value, { label = "Phone number", required = false, strictIndian = true } = {}) {
  const raw = String(value ?? "").trim();
  if (!raw) return required ? `${label} is required` : "";
  const digits = normalizePhone(raw);
  // Allow optional +91 prefix when user pastes a number
  const normalized = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (strictIndian) {
    if (!INDIAN_PHONE_REGEX.test(normalized)) {
      return `Enter a valid 10-digit Indian mobile number (starts with 6–9)`;
    }
  } else if (!TEN_DIGIT_PHONE_REGEX.test(normalized)) {
    return `${label} must be exactly 10 digits`;
  }
  return "";
}

export function validatePincode(value, { required = true } = {}) {
  const s = String(value ?? "").trim();
  if (!s) return required ? "Pincode is required" : "";
  if (!PINCODE_REGEX.test(s)) return "Pincode must be exactly 6 digits";
  return "";
}

export function validateOtp(value, length = 6) {
  const s = String(value ?? "").trim();
  if (!s) return `Please enter the ${length}-digit OTP`;
  const re = length === 4 ? OTP_4_REGEX : OTP_6_REGEX;
  if (!re.test(s)) return `OTP must be exactly ${length} digits`;
  return "";
}

export function validateSlug(value, { label = "Slug", required = true } = {}) {
  const s = String(value ?? "").trim();
  if (!s) return required ? `${label} is required` : "";
  if (!SLUG_REGEX.test(s)) return `${label} can only contain lowercase letters, numbers, and hyphens`;
  return "";
}

export function validateUrl(value, { label = "Image URL", required = false } = {}) {
  const s = String(value ?? "").trim();
  if (!s) return required ? `${label} is required` : "";
  if (!URL_REGEX.test(s)) return `${label} must start with http:// or https://`;
  return "";
}

export function validateNumber(
  value,
  { label = "Value", required = false, min = null, max = null, integer = false, positive = false } = {}
) {
  const raw = String(value ?? "").trim();
  if (raw === "") return required ? `${label} is required` : "";
  const num = Number(raw);
  if (!Number.isFinite(num)) return `Enter a valid number for ${label.toLowerCase()}`;
  if (integer && !Number.isInteger(num)) return `${label} must be a whole number`;
  if (positive && num <= 0) return `${label} must be greater than 0`;
  if (min !== null && num < min) return `${label} must be at least ${min}`;
  if (max !== null && num > max) return `${label} cannot exceed ${max}`;
  return "";
}

export function validateCouponCode(value) {
  const s = String(value ?? "").trim().toUpperCase();
  if (!s) return "Coupon code is required";
  if (s.length < 3 || s.length > 32) return "Coupon code must be 3–32 characters";
  if (!COUPON_CODE_REGEX.test(s)) return "Use only letters, numbers, hyphens, or underscores";
  return "";
}

export function validateFutureDateTime(value, { label = "Expiry date", required = true, mustBeFuture = true } = {}) {
  const s = String(value ?? "").trim();
  if (!s) return required ? `${label} is required` : "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return `Enter a valid ${label.toLowerCase()}`;
  if (mustBeFuture && d.getTime() <= Date.now()) {
    return `${label} must be in the future`;
  }
  return "";
}

export function validateIfsc(value, { required = false } = {}) {
  const s = String(value ?? "").trim().toUpperCase();
  if (!s) return required ? "IFSC code is required" : "";
  if (!IFSC_REGEX.test(s)) return "Enter a valid 11-character IFSC code (e.g. SBIN0001234)";
  return "";
}

export function validateBankAccount(value, { required = false } = {}) {
  const s = String(value ?? "").trim().replace(/\s+/g, "");
  if (!s) return required ? "Account number is required" : "";
  if (!BANK_ACCOUNT_REGEX.test(s)) return "Bank account number must be 9–18 digits";
  return "";
}

export function validateUpi(value, { required = false } = {}) {
  const s = String(value ?? "").trim();
  if (!s) return required ? "UPI ID is required" : "";
  if (!UPI_REGEX.test(s)) return "Enter a valid UPI ID (e.g. name@upi)";
  return "";
}

export function validateVehicleNumber(value, { required = false } = {}) {
  const s = String(value ?? "").trim().toUpperCase();
  if (!s) return required ? "Vehicle number is required" : "";
  if (!VEHICLE_NUMBER_REGEX.test(s)) return "Enter a valid vehicle number (e.g. BR-24-AB-1234)";
  return "";
}

export function validateDrivingLicense(value, { required = false } = {}) {
  const s = String(value ?? "").trim().toUpperCase();
  if (!s) return required ? "Driving license number is required" : "";
  if (!DRIVING_LICENSE_REGEX.test(s)) return "Enter a valid driving license number (e.g. BR2420220012345)";
  return "";
}

export function firstError(errorsObj) {
  if (!errorsObj) return "";
  const val = Object.values(errorsObj).find(Boolean);
  return val || "";
}

export function hasErrors(errorsObj) {
  return Boolean(firstError(errorsObj));
}

/** Thông tin liên hệ hỗ trợ. Biến môi trường được ưu tiên; email chỉ hiện khi chủ web đã cài SUPPORT_EMAIL (không tự bịa địa chỉ). */
export const supportPhone = () => process.env.SUPPORT_PHONE?.trim() || "0708045681";
export const supportEmail = () => process.env.SUPPORT_EMAIL?.trim() || "";

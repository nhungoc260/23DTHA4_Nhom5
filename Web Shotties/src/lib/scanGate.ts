/** Chống gửi lặp khi quét liên tục: một mã còn nằm trước camera thì không gửi lại. Mã phải rời khung hình đủ lâu mới được tính là lượt quét mới. */
export function createScanGate(quietMs = 4000) {
  let last = "", seenAt = 0;
  return {
    accept(value: string, now = Date.now()) { const repeat = value === last && now - seenAt < quietMs; last = value; seenAt = now; return !repeat; },
    touch(now = Date.now()) { seenAt = now; }, // gọi sau khi chờ máy chủ trả lời, để thời gian chờ không bị tính là mã đã rời khung hình
    forget() { last = ""; }, // gửi thất bại (mất mạng) thì cho phép quét lại ngay mã đó
  };
}

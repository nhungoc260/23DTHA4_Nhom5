/** Chống gửi lặp khi quét liên tục: một mã còn nằm trước camera thì không gửi lại. Mã phải rời khung hình đủ lâu mới được tính là lượt quét mới. */
export function createScanGate(quietMs = 4000) {
  let last = "", seenAt = 0;
  return {
    accept(value: string, now = Date.now()) { const repeat = value === last && now - seenAt < quietMs; last = value; seenAt = now; return !repeat; },
    touch(now = Date.now()) { seenAt = now; },
    forget() { last = ""; },
  };
}

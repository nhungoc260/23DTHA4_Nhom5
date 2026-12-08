import { randomBytes, scrypt, timingSafeEqual } from "crypto";
const run = (pw: string, salt: Buffer) => new Promise<Buffer>((res, rej) => scrypt(pw, salt, 64, (e, k) => e ? rej(e) : res(k)));
export async function hashPassword(pw: string) { const salt = randomBytes(16); return `scrypt$${salt.toString("hex")}$${(await run(pw, salt)).toString("hex")}`; }
export async function verifyPassword(pw: string, stored: string) {
  const [alg, s, h] = stored.split("$"); if (alg !== "scrypt" || !s || !h) return false;
  const k = await run(pw, Buffer.from(s, "hex")), hb = Buffer.from(h, "hex"); return k.length === hb.length && timingSafeEqual(k, hb);
}

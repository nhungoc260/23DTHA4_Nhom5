const RATIO = 720 / 284;
export function Logo({ size = 48 }: { size?: number }) {
  return <img src="/brand/logo.png" alt="SHOTTIES" height={size} width={Math.round(size * RATIO)} className="inline-block" />;
}

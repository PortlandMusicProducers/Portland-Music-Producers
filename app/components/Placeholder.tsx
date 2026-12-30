export function Placeholder({ show = true, needs }: { show?: boolean; needs?: string }) {
  if (!show) return null;
  return <strong className="placeholder">[Placeholder{needs && `: ${needs} needed`}]</strong>;
}

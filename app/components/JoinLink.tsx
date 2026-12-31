import { useSiteLinks } from "./useSiteLinks";

export function JoinLink({ className = "button" }: { className?: string }) {
  return <a className={className} href={useSiteLinks().joinForm}>Join your community</a>;
}

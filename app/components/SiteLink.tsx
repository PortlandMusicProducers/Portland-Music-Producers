import { Link, type LinkProps } from "react-router";

/** Internal link that starts loading the next page on hover, focus or touch. */
export function SiteLink(props: LinkProps) {
  return <Link prefetch="intent" {...props} />;
}

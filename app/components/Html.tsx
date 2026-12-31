/**
 * Shows HTML made from the Markdown in content/, which only repository editors can change.
 * Do not use it for anything members submit without sanitising that first.
 */
export function Html({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

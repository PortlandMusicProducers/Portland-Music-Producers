export const site = {
  title: "Portland Music Producers",
  description: "A community of music makers in Portland, Oregon. Finish songs, grow as artists and lift each other up.",
  url: "https://www.portlandmusicproducers.com",
};

/** Title, description and canonical address for a page. `path` starts and ends with "/". */
export function pageMeta(path: string, title?: string, description = site.description) {
  const fullTitle = title ? `${title} | ${site.title}` : site.title;
  return [
    { title: fullTitle },
    { name: "description", content: description },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:url", content: site.url + path },
    { property: "og:image", content: `${site.url}/images/share.jpg` },
    { name: "twitter:card", content: "summary_large_image" },
    { tagName: "link", rel: "canonical", href: site.url + path },
  ];
}

export const site = {
  title: "Portland Music Producers",
  description: "An inclusive community of music producers uplifting one another.",
  url: "https://www.portlandmusicproducers.com",
};

/** Title, description and canonical address for a page. `path` starts and ends with "/". */
export function pageMeta(path: string, title?: string, description = site.description) {
  return [
    { title: title ? `${title} | ${site.title}` : site.title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: site.url + path },
  ];
}

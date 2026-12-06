import { localizedEntries } from "@/data/collections";
import { getHome, localizePath, useTranslations, type Lang } from "@i18n/utils";

/** Ruta del feed de un idioma: la comparten el endpoint, el `<link rel="alternate">` y el pie. */
export const feedPath = (lang: Lang) => `${getHome(lang)}rss.xml`;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** El HTML de la nota va entero en CDATA; un `]]>` dentro lo cerraría antes de tiempo. */
const cdata = (s: string) => `<![CDATA[${s.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;

export async function feed(lang: Lang, site: URL) {
  const t = useTranslations(lang);
  const items = await localizedEntries("notes", lang);
  const index = new URL(localizePath("/notes/", lang), site).href;

  const body = items
    .map(({ slug, entry }) => {
      const url = new URL(localizePath(`/notes/${slug}/`, lang), site).href;
      return `    <item>
      <title>${esc(entry.data.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${entry.data.date.toUTCString()}</pubDate>
      <description>${esc(entry.data.summary)}</description>${entry.data.tags.map((tag) => `\n      <category>${esc(tag)}</category>`).join("")}
      <content:encoded>${cdata(entry.rendered?.html ?? "")}</content:encoded>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${esc(t("meta.notes.title"))}</title>
    <link>${index}</link>
    <description>${esc(t("meta.notes.description"))}</description>
    <language>${lang === "es" ? "es-MX" : "en-US"}</language>
    <atom:link href="${new URL(feedPath(lang), site).href}" rel="self" type="application/rss+xml"/>
${body}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}

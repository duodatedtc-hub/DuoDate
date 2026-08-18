import { Router, type IRouter } from "express";
import { LEGAL_CONTENT } from "../lib/legalContent";

// Public, unauthenticated legal pages. App Store Connect and Google Play both
// require a publicly reachable privacy-policy URL, so these are served as
// simple standalone HTML pages: /api/legal/privacy, /api/legal/terms, etc.

const ACCENT = "#4C29B3";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderDoc(slug: string): string | null {
  const doc = (LEGAL_CONTENT.docs as Record<string, (typeof LEGAL_CONTENT.docs)[keyof typeof LEGAL_CONTENT.docs]>)[slug];
  if (!doc) return null;
  const sections = doc.sections
    .map(
      (s) =>
        `<h2>${escapeHtml(s.heading)}</h2>\n<p>${escapeHtml(s.body)}</p>`,
    )
    .join("\n");
  const nav = LEGAL_CONTENT.order
    .map((o) => {
      const d = LEGAL_CONTENT.docs[o];
      return o === slug
        ? `<span class="nav-item active">${escapeHtml(d.title)}</span>`
        : `<a class="nav-item" href="/api/legal/${o}">${escapeHtml(d.title)}</a>`;
    })
    .join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(doc.title)} — DuoDate</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #17171b; background: #f7f7f8; }
  .wrap { max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  .brand { font-weight: 700; font-size: 20px; color: ${ACCENT}; margin-bottom: 24px; }
  .nav { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 28px; }
  .nav-item { font-size: 13px; padding: 6px 12px; border-radius: 999px; border: 1px solid #e3e3e8; background: #fff; color: #17171b; text-decoration: none; }
  .nav-item.active { background: ${ACCENT}; border-color: ${ACCENT}; color: #fff; }
  h1 { font-size: 28px; margin: 0 0 4px; }
  .sub { color: #6b6b74; margin: 0 0 4px; }
  .updated { color: #9a9aa3; font-size: 13px; margin-bottom: 24px; }
  .intro { background: #fff; border: 1px solid #e9e9ee; border-radius: 14px; padding: 18px 20px; line-height: 1.6; }
  h2 { font-size: 17px; margin: 28px 0 8px; }
  p { line-height: 1.65; margin: 0 0 12px; color: #33333a; }
  footer { margin-top: 40px; color: #9a9aa3; font-size: 13px; }
  a { color: ${ACCENT}; }
</style>
</head>
<body>
<div class="wrap">
  <div class="brand">DuoDate</div>
  <nav class="nav">${nav}</nav>
  <h1>${escapeHtml(doc.title)}</h1>
  <p class="sub">${escapeHtml(doc.subtitle)}</p>
  <p class="updated">Last updated: ${escapeHtml(doc.lastUpdated)}</p>
  <div class="intro">${escapeHtml(doc.intro)}</div>
  ${sections}
  <footer>Questions? Contact <a href="mailto:support@duodate.app">support@duodate.app</a>.</footer>
</div>
</body>
</html>`;
}

const legalRouter: IRouter = Router();

legalRouter.get("/legal/:slug", (req, res) => {
  const html = renderDoc(req.params.slug);
  if (!html) {
    res.status(404).type("text/plain").send("Document not found");
    return;
  }
  res.type("html").send(html);
});

export default legalRouter;

import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const SITE = "https://harshit.buzz/Usefolio/"; // only used in link previews, which need a full address
const PAGES = [
  { file: "index.html", name: "Home" },
  { file: "how-to-use.html", name: "How to use it" },
  { file: "numbers.html", name: "The numbers" },
  { file: "about.html", name: "About" },
  { file: "privacy.html", name: "Privacy" },
];

// The website pages are plain HTML. This adds the shared head, header and footer to each of them,
// and keeps only the wording that is true for this build: with or without email accounts.
function sitePages(accounts: boolean): Plugin {
  return {
    name: "usefolio-site-pages",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const file = ctx.path.split("/").pop() || "index.html";
        const links = (pages: typeof PAGES) =>
          pages.map((p) => `<a href="./${p.file}"${p.file === file ? ' aria-current="page"' : ""}>${p.name}</a>`).join("\n");
        const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? "Usefolio";
        const about = html.match(/<meta name="description" content="(.*?)"/)?.[1] ?? "";
        return html
          .replace(/<!-- accounts:(on|off) -->([\s\S]*?)<!-- \/accounts -->/g, (_, when, text) => ((when === "on") === accounts ? text : ""))
          .replace("<!-- site:head -->", `
    <meta name="theme-color" content="#0f766e" />
    <link rel="icon" type="image/svg+xml" href="./favicon.svg" />
    <link rel="apple-touch-icon" href="./site/icon-180.png" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${about}" />
    <meta property="og:url" content="${SITE}${file === "index.html" ? "" : file}" />
    <meta property="og:image" content="${SITE}site/preview.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="stylesheet" href="/src/styles.css" />
    <link rel="stylesheet" href="/src/site/site.css" />`)
          .replace("<!-- site:header -->", `
    <a class="skip" href="#main">Skip to content</a>
    <header class="site-top">
      <a class="uf-brand uf-brand-md" href="./index.html" aria-label="Usefolio home">
        <img src="./favicon.svg" width="30" height="30" alt="" />
        <span class="uf-wordmark">usefolio<span class="uf-dot">.</span></span>
      </a>
      <nav aria-label="Pages">${links(PAGES.slice(1, 4))}</nav>
      <a class="site-btn small" href="./app.html" data-start>Open the app</a>
    </header>`)
          .replace("<!-- site:footer -->", `
    <footer class="site-foot">
      <p><strong>For learning only. Not investment advice.</strong> Usefolio is not a SEBI-registered adviser and never tells you to buy, sell or hold a share. Company numbers come from a free, unofficial source and can be late or wrong. Check the company's own filings, and talk to a SEBI-registered adviser before you invest.</p>
      <p>Brand names belong to their owners. None of the companies shown here sponsor or endorse Usefolio.</p>
      <nav aria-label="All pages">${links(PAGES)}
        <a href="https://github.com/1997agarwal/Usefolio">Code on GitHub</a>
      </nav>
    </footer>
    <script type="module" src="/src/site/site.ts"></script>`);
      },
    },
  };
}

// Anything starting with VITE_ ends up in the public page. Stop the build if someone puts a secret key there.
function refuseSecretKey(key: string) {
  let role = "";
  try {
    role = JSON.parse(atob((key.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/"))).role ?? "";
  } catch {
    // Not a legacy key.
  }
  if (key.startsWith("sb_secret_") || role === "service_role") {
    throw new Error("VITE_SUPABASE_KEY is a secret key. Use the publishable key, and replace the secret one in Supabase now.");
  }
}

// base './' so the build works on GitHub Pages under any repo name.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  refuseSecretKey(env.VITE_SUPABASE_KEY ?? "");
  return {
    base: "./",
    plugins: [react(), sitePages(Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_KEY))],
    build: { rollupOptions: { input: [...PAGES.map((p) => p.file), "app.html"] } },
  };
});

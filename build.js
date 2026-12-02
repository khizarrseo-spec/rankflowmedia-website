const fs = require("fs");
const path = require("path");

const root = __dirname;
const output = path.join(root, "dist");
const source = path.join(root, "src");
const contentDir = path.join(root, "content", "pages");
const blogContentDir = path.join(root, "content", "blog");

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

const pages = [
  ["index.html", "home"],
  ["about.html", "about"],
  ["services.html", "services"],
  ["contact.html", "contact"],
  ["guest-posting.html", "guest-posting"],
  ["link-insertion.html", "link-insertion"],
  ["seo-outreach.html", "seo-outreach"]
];

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

for (const [filename, key] of pages) {
  const templatePath = path.join(source, filename);
  const dataPath = path.join(contentDir, key + ".json");
  const template = fs.readFileSync(templatePath, "utf8");
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  const html = template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (match, field) => {
    if (!(field in data)) {
      throw new Error("Missing content field '" + field + "' in " + key + ".json");
    }
    return escapeHtml(data[field]);
  });
  fs.writeFileSync(path.join(output, filename), html);
}

const portfolioSource = path.join(source, "portfolio.html");
if (fs.existsSync(portfolioSource)) {
  fs.copyFileSync(portfolioSource, path.join(output, "portfolio.html"));
}

// Ensure the clean /portfolio URL serves the static portfolio page.\nfs.writeFileSync(path.join(output, "_redirects"), "/portfolio /portfolio.html 200\\n/portfolio/ /portfolio.html 200\\n");\n\nconst thankYouSource = path.join(source, "thank-you.html");
if (fs.existsSync(thankYouSource)) {
  fs.copyFileSync(thankYouSource, path.join(output, "thank-you.html"));
}

for (const item of ["styles.css", "script.js"]) {
  fs.copyFileSync(path.join(root, item), path.join(output, item));
}

const uploadsSource = path.join(root, "public", "uploads");
if (fs.existsSync(uploadsSource)) {
  fs.cpSync(uploadsSource, path.join(output, "uploads"), { recursive: true });
}

const blogSource = path.join(root, "blog");
if (fs.existsSync(blogSource)) {
  fs.cpSync(blogSource, path.join(output, "blog"), { recursive: true });
}

function renderMarkdown(markdown) {
  const lines = String(markdown || "").replace(/\r/g, "").split("\n");
  const html = [];
  let paragraph = [];
  let listOpen = false;
  const inline = value => escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  const flushParagraph = () => {
    if (paragraph.length) {
      html.push("<p>" + inline(paragraph.join(" ")) + "</p>");
      paragraph = [];
    }
  };
  const closeList = () => {
    if (listOpen) {
      html.push("</ul>");
      listOpen = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      closeList();
      continue;
    }
    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      closeList();
      const level = heading[1].length + 1;
      html.push("<h" + level + ">" + inline(heading[2]) + "</h" + level + ">");
    } else if (/^[-*]\s+/.test(trimmed)) {
      flushParagraph();
      if (!listOpen) {
        html.push("<ul>");
        listOpen = true;
      }
      html.push("<li>" + inline(trimmed.replace(/^[-*]\s+/, "")) + "</li>");
    } else {
      closeList();
      paragraph.push(trimmed);
    }
  }
  flushParagraph();
  closeList();
  return html.join("\n");
}

function slugify(value) {
  return String(value || "article").toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "article";
}

function readFrontMatter(file) {
  const raw = fs.readFileSync(file, "utf8");
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!match) return null;
  const data = {};
  for (const line of match[1].split("\n")) {
    const field = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (field) data[field[1]] = field[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  data.body = match[2] || "";
  return data;
}

const posts = [];
if (fs.existsSync(blogContentDir)) {
  for (const file of fs.readdirSync(blogContentDir).filter(name => name.endsWith(".md"))) {
    const post = readFrontMatter(path.join(blogContentDir, file));
    if (post && post.title) posts.push({ ...post, slug: slugify(path.basename(file, ".md")) });
  }
}
posts.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

const blogIndexPath = path.join(output, "blog", "index.html");
if (fs.existsSync(blogIndexPath)) {
  let indexHtml = fs.readFileSync(blogIndexPath, "utf8");
  const cards = posts.map(post => {
    const image = post.cover
      ? '<img src="' + escapeHtml(post.cover) + '" alt="' + escapeHtml(post.title) + '" style="width:100%;height:210px;object-fit:cover;border-radius:12px 12px 0 0">'
      : "";
    const date = post.date ? '<p class="eyebrow">' + escapeHtml(post.date) + '</p>' : "";
    return '<article style="border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;background:#fff">' +
      image + '<div style="padding:22px">' + date +
      '<h2><a href="/blog/' + encodeURIComponent(post.slug) + '/">' + escapeHtml(post.title) + '</a></h2>' +
      '<p>' + escapeHtml(post.excerpt || "") + '</p>' +
      '<a href="/blog/' + encodeURIComponent(post.slug) + '/">Read article →</a></div></article>';
  }).join("\n");
  const listing = posts.length
    ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px">' + cards + '</div>'
    : '<div class="article-placeholder"><h2>Insights coming soon.</h2><p>We are preparing original articles for the RankFlowMedia blog. Please check back soon.</p></div>';
  indexHtml = indexHtml.replace(/<div class="article-placeholder">[\s\S]*?<\/div>/, listing);
  fs.writeFileSync(blogIndexPath, indexHtml);
}

for (const post of posts) {
  const postDir = path.join(output, "blog", post.slug);
  fs.mkdirSync(postDir, { recursive: true });
  const image = post.cover
    ? '<img src="' + escapeHtml(post.cover) + '" alt="' + escapeHtml(post.title) + '" style="width:100%;max-height:440px;object-fit:cover;border-radius:14px;margin:24px 0">'
    : "";
  const articleHtml = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escapeHtml(post.title) + ' | RankFlowMedia</title><meta name="description" content="' + escapeHtml(post.excerpt || "") + '">' +
    '<link rel="stylesheet" href="../../styles.css"></head><body>' +
    '<header class="topbar"><div class="wrap nav"><a class="brand" href="/">RANKFLOW<span>MEDIA</span></a>' +
    '<nav class="navlinks"><a href="/">Home</a><a href="/about.html">About</a><a href="/services.html">My Services</a><a href="/seo-outreach.html">SEO Outreach</a><a href="/portfolio.html">Portfolio</a><a href="/blog/">Blog</a><a href="/contact.html">Contact</a></nav>' +
    '<a class="btn nav-cta" href="/contact.html">Let\'s Talk →</a></div></header>' +
    '<main><section class="pagehero"><div class="wrap"><p class="eyebrow">' + escapeHtml(post.date || "") + '</p><h1>' + escapeHtml(post.title) + '</h1>' +
    '<p class="lead">' + escapeHtml(post.excerpt || "") + '</p>' + image + '</div></section>' +
    '<section class="section"><div class="wrap" style="max-width:820px"><article class="article-content" style="line-height:1.85">' + renderMarkdown(post.body) + '</article>' +
    '<p style="margin-top:36px"><a href="/blog/">← Back to all insights</a></p></div></section></main>' +
    '<footer class="footer"><div class="wrap footer-inner"><div>© <span data-year></span> RankFlowMedia. Link building with relevance and care.</div><div class="footer-links"><a href="/">Home</a><a href="/services.html">Services</a><a href="/contact.html">Contact</a></div></div></footer>' +
    '<script src="../../script.js"></script></body></html>';
  fs.writeFileSync(path.join(postDir, "index.html"), articleHtml);
}

console.log("RankFlowMedia website built successfully in dist/");

// Redeploy after enabling Netlify form detection.

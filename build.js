const fs = require("fs");
const path = require("path");

const root = __dirname;
const output = path.join(root, "dist");
const source = path.join(root, "src");
const sitesDir = path.join(root, "content", "sites");

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

const sites = fs.existsSync(sitesDir)
  ? fs.readdirSync(sitesDir).filter(file => file.toLowerCase().endsWith(".json")).map(file => {
      try { return JSON.parse(fs.readFileSync(path.join(sitesDir, file), "utf8")); }
      catch (error) { throw new Error("Invalid site listing JSON: " + file + " — " + error.message); }
    }).filter(site => String(site.status || "Active").toLowerCase() === "active" && site.domain)
  : [];

const cards = sites.map(site => {
  const domain = escapeHtml(site.domain);
  const service = escapeHtml(site.service || "Guest Posting / Link Insertion");
  const niche = escapeHtml(site.niche || "Not specified");
  const dr = site.dr === 0 || site.dr ? escapeHtml(site.dr) : "—";
  const traffic = site.organic_traffic === 0 || site.organic_traffic ? escapeHtml(Number(site.organic_traffic).toLocaleString("en-US")) : "—";
  const countries = escapeHtml(site.countries || "—");
  const price = escapeHtml(site.price || "Ask for price");
  const notes = escapeHtml(site.notes || "");
  const url = site.website_url && /^https?:\/\//i.test(site.website_url) ? site.website_url : (site.website_url ? "https://" + site.website_url : "");
  const safeUrl = escapeHtml(url);
  const message = encodeURIComponent("Hi RankFlowMedia, I am interested in " + site.domain + " for " + (site.service || "link building") + ". Please share details.");
  return `<article class="site-card" data-service="${escapeHtml(String(site.service || "").toLowerCase())}" data-search="${escapeHtml([site.domain, site.niche, site.service, site.countries].join(" ").toLowerCase())}">
    <div class="site-card-top"><span class="site-type">${service}</span><span class="availability">Available</span></div>
    <h3>${safeUrl ? `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${domain} ↗</a>` : domain}</h3>
    <p class="muted niche">${niche}</p>
    <div class="metrics"><div><small>DR</small><strong>${dr}</strong></div><div><small>Monthly Traffic</small><strong>${traffic}</strong></div><div><small>Countries</small><strong>${countries}</strong></div></div>
    ${notes ? `<p class="site-notes">${notes}</p>` : ""}
    <div class="site-card-bottom"><strong>${price}</strong><a class="btn" href="https://wa.me/923047411349?text=${message}" target="_blank" rel="noopener">Enquire ↗</a></div>
  </article>`;
}).join("\n");

const template = fs.readFileSync(path.join(source, "posts.html"), "utf8");
const html = template
  .replaceAll("{{site_cards}}", cards || '<div class="empty-state"><h3>Website listings are being updated</h3><p>New Guest Posting and Link Insertion websites will appear here soon. Please contact us for current availability.</p><a class="btn" href="https://wa.me/923047411349" target="_blank" rel="noopener">Contact RankFlowMedia ↗</a></div>')
  .replaceAll("{{total_count}}", String(sites.length));
fs.writeFileSync(path.join(output, "index.html"), html);
fs.writeFileSync(path.join(output, "posts.html"), html);

for (const item of ["styles.css", "script.js"]) {
  fs.copyFileSync(path.join(root, item), path.join(output, item));
}
const uploadsSource = path.join(root, "public", "uploads");
if (fs.existsSync(uploadsSource)) fs.cpSync(uploadsSource, path.join(output, "uploads"), { recursive: true });

console.log("RankFlowMedia Posts page built with " + sites.length + " active website listings.");

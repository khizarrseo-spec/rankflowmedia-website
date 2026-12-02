const fs = require("fs");
const path = require("path");

const root = __dirname;
const output = path.join(root, "dist");
const source = path.join(root, "src");
const contentDir = path.join(root, "content", "pages");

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

for (const [filename, key] of pages) {
  const templatePath = path.join(source, filename);
  const dataPath = path.join(contentDir, key + ".json");
  const template = fs.readFileSync(templatePath, "utf8");
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  const html = template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (match, field) => {
    if (!(field in data)) {
      throw new Error("Missing content field '" + field + "' in " + key + ".json");
    }
    return String(data[field]).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  });
  fs.writeFileSync(path.join(output, filename), html);
}

const thankYouSource = path.join(source, "thank-you.html");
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

console.log("RankFlowMedia website built successfully in dist/");

// Redeploy after enabling Netlify form detection.

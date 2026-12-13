import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [sourceArg, pdfArg, titleArg] = process.argv.slice(2);
if (!sourceArg || !pdfArg) {
  throw new Error("Usage: node scripts/generate-egc-doc-pdf.mjs <source.md> <output.pdf> [title]");
}

const root = path.resolve(process.cwd());
const source = path.resolve(sourceArg);
const pdfPath = path.resolve(pdfArg);
const htmlPath = pdfPath.replace(/\.pdf$/i, ".html");
const title = titleArg || "EGC - Document";
const markdown = fs.readFileSync(source, "utf8").replace(/\r/g, "");
const lines = markdown.split("\n");
let body = "";
let i = 0;

const escapeHtml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const inline = (value) =>
  escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

while (i < lines.length) {
  const line = lines[i];
  if (!line.trim()) {
    i += 1;
    continue;
  }

  const heading = line.match(/^(#{1,6})\s+(.+)$/);
  if (heading) {
    const level = heading[1].length;
    body += `<h${level}>${inline(heading[2])}</h${level}>`;
    i += 1;
    continue;
  }

  const image = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
  if (image) {
    const imagePath = path.resolve(path.dirname(source), image[2]);
    if (fs.existsSync(imagePath)) {
      body += `<figure><img src="file://${imagePath.replaceAll("\\", "/")}"><figcaption>${escapeHtml(image[1])}</figcaption></figure>`;
    } else {
      body += `<div class="proof-placeholder"><strong>${escapeHtml(image[1])}</strong><span>Zone réservée à la capture d'écran</span></div>`;
    }
    i += 1;
    continue;
  }

  if (line.trim().startsWith("|")) {
    const table = [];
    while (i < lines.length && lines[i].trim().startsWith("|")) {
      table.push(lines[i].trim());
      i += 1;
    }
    const rows = table
      .filter((row) => !/^\|?[\s|:-]+\|?$/.test(row))
      .map((row) =>
        row
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => cell.trim()),
      );
    if (rows.length) {
      body += "<table><thead><tr>";
      body += rows[0].map((cell) => `<th>${inline(cell)}</th>`).join("");
      body += "</tr></thead><tbody>";
      body += rows
        .slice(1)
        .map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`)
        .join("");
      body += "</tbody></table>";
    }
    continue;
  }

  if (/^```/.test(line.trim())) {
    i += 1;
    const code = [];
    while (i < lines.length && !/^```/.test(lines[i].trim())) {
      code.push(lines[i]);
      i += 1;
    }
    i += 1;
    body += `<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`;
    continue;
  }

  if (/^-\s+/.test(line)) {
    body += "<ul>";
    while (i < lines.length && /^-\s+/.test(lines[i])) {
      body += `<li>${inline(lines[i].replace(/^-\s+/, ""))}</li>`;
      i += 1;
    }
    body += "</ul>";
    continue;
  }

  body += `<p>${inline(line)}</p>`;
  i += 1;
}

const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 13mm 14mm 15mm; }
    * { box-sizing: border-box; }
    body { font: 9pt/1.38 Arial, sans-serif; color: #202a38; margin: 0; }
    h1, h2, h3 { color: #173d72; break-after: avoid; page-break-after: avoid; }
    h1 { font-size: 24pt; line-height: 1.12; margin: 0 0 14px; border-bottom: 3px solid #d4aa3f; padding-bottom: 8px; }
    h2 { font-size: 16pt; margin: 18px 0 8px; border-bottom: 1px solid #d4aa3f; padding-bottom: 4px; break-before: page; page-break-before: always; }
    h1 + h2 { break-before: avoid; page-break-before: avoid; }
    h3 { font-size: 11pt; margin: 12px 0 5px; }
    p { margin: 4px 0 8px; }
    ul { margin: 4px 0 8px 18px; padding: 0; }
    li { margin: 3px 0; }
    table { width: 100%; border-collapse: collapse; font-size: 7.7pt; margin: 7px 0 10px; }
    th { text-align: left; color: white; background: #173d72; padding: 5px 6px; }
    td { vertical-align: top; border: 1px solid #d8dee8; padding: 5px 6px; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    code { background: #edf1f6; border-radius: 3px; padding: 1px 3px; }
    pre { background: #f2f5f9; border: 1px solid #d8dee8; border-radius: 6px; padding: 8px 10px; font-size: 8pt; }
    figure { margin: 8px 0 12px; break-inside: avoid; page-break-inside: avoid; }
    figure img { display: block; max-width: 100%; max-height: 150mm; object-fit: contain; margin: 0 auto; border: 1px solid #d8dee8; }
    figcaption { text-align: center; font-size: 8pt; color: #66758a; margin-top: 4px; }
    .proof-placeholder { height: 70mm; margin: 8px 0 12px; border: 2px dashed #9fb0c4; border-radius: 8px; background: #f7f9fc; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #526176; break-inside: avoid; page-break-inside: avoid; }
    .proof-placeholder strong { display: block; font-size: 13pt; margin-bottom: 5px; }
  </style>
</head>
<body>${body}</body>
</html>`;

fs.writeFileSync(htmlPath, html, "utf8");

const edgeCandidates = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const executable = edgeCandidates.find((candidate) => fs.existsSync(candidate));
if (!executable) throw new Error("Navigateur Edge/Chrome introuvable.");

execFileSync(executable, [
  "--headless",
  "--disable-gpu",
  "--no-pdf-header-footer",
  `--print-to-pdf=${pdfPath}`,
  `file://${htmlPath.replaceAll("\\", "/")}`,
], { windowsHide: true, stdio: "inherit" });

console.log(pdfPath);

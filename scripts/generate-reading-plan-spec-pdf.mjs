import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(process.cwd());
const source = path.join(root, "docs", "specification-plan-test-plans-lecture-code.md");
const htmlPath = path.join(root, "docs", "specification-plan-test-plans-lecture-code.html");
const pdfPath = path.join(root, "docs", "specification-plan-test-plans-lecture-code.pdf");

const escapeHtml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const inline = (value) =>
  escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

const markdown = fs.readFileSync(source, "utf8");
const lines = markdown.replace(/\r/g, "").split("\n");
let body = "";
let i = 0;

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

  if (line.trim() === "```json") {
    i += 1;
    const code = [];
    while (i < lines.length && lines[i].trim() !== "```") {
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

  if (/^\d+\.\s+/.test(line)) {
    body += "<ol>";
    while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
      body += `<li>${inline(lines[i].replace(/^\d+\.\s+/, ""))}</li>`;
      i += 1;
    }
    body += "</ol>";
    continue;
  }

  body += `<p>${inline(line)}</p>`;
  i += 1;
}

const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>EGC - Spécification et plan de test Plans de lecture</title>
  <style>
    @page { size: A4; margin: 14mm 15mm 15mm; }
    * { box-sizing: border-box; }
    body { font: 9.3pt/1.38 Arial, sans-serif; color: #1d2735; margin: 0; }
    h1, h2, h3 { color: #173d72; margin: 12px 0 7px; break-after: avoid; }
    h1 { font-size: 24pt; line-height: 1.12; border-bottom: 3px solid #d5a82f; padding-bottom: 8px; }
    h2 { font-size: 16pt; border-bottom: 1px solid #d5a82f; padding-bottom: 4px; break-before: page; }
    h1 + h2 { break-before: avoid; }
    h2:first-of-type { break-before: avoid; }
    h3 { font-size: 11pt; }
    p { margin: 5px 0 8px; }
    ul, ol { margin: 5px 0 8px 18px; padding: 0; }
    li { margin: 3px 0; }
    table { width: 100%; border-collapse: collapse; font-size: 8pt; margin: 7px 0 10px; }
    th { text-align: left; color: white; background: #173d72; padding: 5px 6px; }
    td { vertical-align: top; border: 1px solid #d8dee8; padding: 5px 6px; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    code { background: #edf1f6; border-radius: 3px; padding: 1px 3px; }
    pre { background: #f2f5f9; border: 1px solid #d8dee8; border-radius: 6px; padding: 8px 10px; font-size: 8pt; overflow-wrap: anywhere; break-inside: avoid; }
  </style>
</head>
<body>
  ${body}
</body>
</html>`;

fs.writeFileSync(htmlPath, html, "utf8");

const edgeCandidates = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const executable = edgeCandidates.find((candidate) => fs.existsSync(candidate));
if (!executable) {
  throw new Error("Aucun navigateur compatible Edge/Chrome n'a été trouvé.");
}

execFileSync(executable, [
  "--headless",
  "--disable-gpu",
  "--no-pdf-header-footer",
  `--print-to-pdf=${pdfPath}`,
  `file://${htmlPath.replaceAll("\\", "/")}`,
], { windowsHide: true, stdio: "inherit" });

console.log(pdfPath);

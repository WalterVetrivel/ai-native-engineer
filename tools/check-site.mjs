#!/usr/bin/env node
/**
 * check-site.mjs
 * Verifies CSP, zero inline scripts/styles, zero banned DOM APIs, zero API keys,
 * zero course dates, and zero third-party asset URLs.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const errors = [];

function walk(dir, ext, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === "node_modules" || e.name === "partials" || e.name === "tools") continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, ext, out);
    else if (e.name.endsWith(ext)) out.push(full);
  }
  return out;
}

const datePatterns = [
  /17\.12\.2026/,
  /24\.12\.2026/,
  /December\s+17/i,
  /December\s+24/i,
  /Dec\s+17/i,
  /Dec\s+24/i
];

// 1. Check HTML pages
for (const file of walk(ROOT, ".html")) {
  const rel = path.relative(ROOT, file);
  const html = fs.readFileSync(file, "utf8");

  if (!html.includes('http-equiv="Content-Security-Policy"')) {
    errors.push(`${rel}: missing Content-Security-Policy meta tag`);
  }
  if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) {
    errors.push(`${rel}: contains inline <script>`);
  }
  if (/<style\b/i.test(html)) {
    errors.push(`${rel}: contains inline <style> block`);
  }
  if (/\sstyle="/i.test(html)) {
    errors.push(`${rel}: contains inline style="..." attribute`);
  }
  if (/gsk_[A-Za-z0-9]{20,}/.test(html)) {
    errors.push(`${rel}: contains real-looking Groq API key`);
  }
  if (/(?:src|href)="https?:\/\/[^"]*\.(?:js|css|woff2?)"/i.test(html)) {
    errors.push(`${rel}: references third-party script, stylesheet, or font`);
  }
  for (const re of datePatterns) {
    if (re.test(html)) {
      errors.push(`${rel}: contains forbidden course date (${re})`);
    }
  }
}

// 2. Check JS modules
const jsDir = path.join(ROOT, "assets/js");
const bannedJs = [/\.innerHTML\b/, /\.outerHTML\b/, /insertAdjacentHTML\b/, /document\.write\b/, /\beval\(/];
if (fs.existsSync(jsDir)) {
  for (const file of walk(jsDir, ".js")) {
    const rel = path.relative(ROOT, file);
    const code = fs.readFileSync(file, "utf8");
    for (const re of bannedJs) {
      if (re.test(code)) {
        errors.push(`${rel}: uses banned API matching ${re}`);
      }
    }
    if (/gsk_[A-Za-z0-9]{20,}/.test(code)) {
      errors.push(`${rel}: contains real-looking Groq API key`);
    }
  }
}

if (errors.length) {
  console.error("check-site.mjs FAILED:");
  for (const err of errors) console.error(" -", err);
  process.exit(1);
}
console.log("check-site.mjs PASSED: 0 policy or security violations.");

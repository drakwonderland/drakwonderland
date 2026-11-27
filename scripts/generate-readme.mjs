import fs from "node:fs";
import path from "node:path";

const USERNAME = process.env.GH_USERNAME || "drakwonderland";
const TOKEN = process.env.GITHUB_TOKEN || "";
const ROOT = path.resolve(import.meta.dirname, "..");
const ASSETS_DIR = path.join(ROOT, "assets");
const README_PATH = path.join(ROOT, "README.md");
const CACHE_PATH = path.join(ROOT, "scripts", ".lang-cache.json");

const LANG_COLORS = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  HTML: "#e34c26",
  Java: "#e78b24",
  CSS: "#7e5bef",
  Python: "#3572A5",
  PHP: "#777BB4",
  C: "#555555",
  "C++": "#f34b7d",
  PLpgSQL: "#336791",
  Hack: "#878787",
  Go: "#00ADD8",
  Rust: "#dea584",
  Shell: "#89e051",
};

const DEFAULT_COLOR = "#60a5fa";

function escXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedStr) {
  let state = hashSeed(seedStr) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

async function ghJson(url) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "repo-galaxy-generator",
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}: ${await res.text()}`);
  }
  return res.json();
}

async function fetchContributions(username) {
  const res = await fetch(`https://github.com/users/${username}/contributions`, {
    headers: { "User-Agent": "repo-galaxy-generator" },
  });
  if (!res.ok) {
    throw new Error(`Contributions fetch ${res.status}`);
  }
  const html = await res.text();
  const countMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const totalContributions = countMatch
    ? Number(countMatch[1].replace(/,/g, ""))
    : 0;

  const days = [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d+)"/g)]
    .map((m) => ({ date: m[1], level: Number(m[2]) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  let cur = 0;
  let longestStreak = 0;
  for (const d of days) {
    if (d.level > 0) {
      cur++;
      if (cur > longestStreak) longestStreak = cur;
    } else {
      cur = 0;
    }
  }
  return { totalContributions, longestStreak };
}

function relativeTime(isoStr, nowMs) {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(isoStr).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function wrapText(text, maxChars, maxLines) {
  const clean = (text || "").trim() || "No description provided.";
  const words = clean.split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w.length > maxChars ? w.slice(0, maxChars - 3) + "..." : w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }
  const usedWords = lines.join(" ").split(/\s+/).length;
  if (usedWords < words.length && lines.length === maxLines) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] =
      last.length > maxChars - 3 ? last.slice(0, maxChars - 3) + "..." : last + "...";
  }
  return lines;
}

function langColor(lang) {
  return LANG_COLORS[lang] || DEFAULT_COLOR;
}

function projectGalaxyPoint(r, theta, cx, cy) {
  const tilt = -0.24;
  const x0 = r * Math.cos(theta) * 1.18;
  const y0 = r * Math.sin(theta) * 0.68;
  return {
    x: cx + x0 * Math.cos(tilt) - y0 * Math.sin(tilt),
    y: cy + x0 * Math.sin(tilt) + y0 * Math.cos(tilt),
  };
}

function renderRepoGalaxySvg(data) {
  const { username, totalStars, repoCount, topLangs, repos } = data;
  const W = 900;
  const H = 360;
  const CX = 605;
  const CY = 184;
  const rng = makeRng(`${username}-galaxy-v1`);

  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Repo Galaxy for @${escXml(username)}">`
  );
  parts.push(`<style>
    @keyframes galaxyRotateIn {
      0% { opacity: 0.75; transform: rotate(-16deg) scale(0.96); }
      100% { opacity: 1; transform: rotate(0deg) scale(1); }
    }
    @keyframes orbitSweep {
      0% { transform: rotate(-14deg); }
      100% { transform: rotate(346deg); }
    }
    @keyframes coreBreathe {
      0%, 100% { transform: scale(1); opacity: 0.9; }
      50% { transform: scale(1.18); opacity: 1; }
    }
    @keyframes starTwinkle {
      0%, 100% { opacity: 0.35; }
      50% { opacity: 0.95; }
    }
    @keyframes heroHaloPulse {
      0%, 100% { transform: scale(0.94); opacity: 0.88; }
      50% { transform: scale(1.2); opacity: 1; }
    }
    @keyframes labelSlide {
      0% { opacity: 0.72; transform: translateY(4px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    .galaxy-spin {
      transform-box: fill-box;
      transform-origin: center;
      animation: galaxyRotateIn 1.8s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .orbit-ring {
      transform-box: fill-box;
      transform-origin: center;
      animation: orbitSweep 4.6s linear 1 both;
    }
    .core-glow {
      transform-box: fill-box;
      transform-origin: center;
      animation: coreBreathe 2.2s ease-in-out 2 both;
    }
    .twinkle-a { animation: starTwinkle 2.1s ease-in-out 0s 2 both; }
    .twinkle-b { animation: starTwinkle 2.1s ease-in-out 0.6s 2 both; }
    .twinkle-c { animation: starTwinkle 2.1s ease-in-out 1.2s 2 both; }
    .hero-star {
      transform-box: fill-box;
      transform-origin: center;
      animation: heroHaloPulse 1.5s ease-in-out 3 both;
    }
    .arm-row { animation: labelSlide 0.7s ease-out both; }
    .arm-0 { animation-delay: 0.1s; }
    .arm-1 { animation-delay: 0.22s; }
    .arm-2 { animation-delay: 0.34s; }
    .arm-3 { animation-delay: 0.46s; }
    @media (prefers-reduced-motion: reduce) {
      .galaxy-spin, .orbit-ring, .core-glow, .twinkle-a, .twinkle-b, .twinkle-c, .hero-star, .arm-row {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    }
  </style>`);
  parts.push(`<defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#080d1a"/>
      <stop offset="55%" stop-color="#0a1122"/>
      <stop offset="100%" stop-color="#070b16"/>
    </linearGradient>
    <radialGradient id="nebulaCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.32"/>
      <stop offset="22%" stop-color="#3b82f6" stop-opacity="0.16"/>
      <stop offset="55%" stop-color="#312e81" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#080d1a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="starGlowWarm" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fef3c7" stop-opacity="0.95"/>
      <stop offset="35%" stop-color="#f59e0b" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="starGlowCool" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.9"/>
      <stop offset="40%" stop-color="#3b82f6" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="cardClip"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15"/></clipPath>
  </defs>`);

  parts.push(
    `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="url(#bgGrad)" stroke="#1e2942" stroke-width="1"/>`
  );
  parts.push(`<g clip-path="url(#cardClip)">`);
  parts.push(`<ellipse cx="${CX}" cy="${CY}" rx="250" ry="155" fill="url(#nebulaCore)"/>`);

  // Background starfield with staggered twinkle classes
  const starPalette = ["#cbd5e1", "#93c5fd", "#fde68a", "#e2e8f0"];
  const twinkleClasses = ["twinkle-a", "twinkle-b", "twinkle-c", ""];
  for (let i = 0; i < 165; i++) {
    const sx = 240 + rng() * (W - 255);
    const sy = 14 + rng() * (H - 28);
    const sr = 0.45 + rng() * 0.95;
    const op = (0.18 + rng() * 0.42).toFixed(2);
    const col = starPalette[Math.floor(rng() * starPalette.length)];
    const cls = i % 3 === 0 ? ` class="${twinkleClasses[i % 3]}"` : "";
    parts.push(`<circle${cls} cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="${col}" opacity="${op}"/>`);
  }

  parts.push(`<g class="galaxy-spin">`);
  const armColors = topLangs.length
    ? topLangs.map((l) => l.color)
    : ["#3178c6", "#f1e05a", "#e34c26", "#e78b24"];
  const numArms = Math.max(3, Math.min(4, armColors.length));
  for (let a = 0; a < numArms; a++) {
    const baseAngle = a * ((Math.PI * 2) / numArms) + 0.4;
    const col = armColors[a % armColors.length];
    for (let i = 0; i < 68; i++) {
      const t = 0.06 + (i / 68) * 0.94;
      const spread = (rng() - 0.5) * (10 + t * 26);
      const angleJitter = (rng() - 0.5) * 0.34;
      const r = 16 + t * 168 + spread;
      const theta = baseAngle + t * 2.55 + angleJitter;
      const pt = projectGalaxyPoint(r, theta, CX, CY);
      if (pt.x < 250 || pt.x > W - 16 || pt.y < 14 || pt.y > H - 14) continue;
      const pr = 0.7 + (1 - t * 0.55) * 1.45 * rng() + 0.3;
      const op = (0.22 + (1 - t * 0.5) * 0.52 * rng()).toFixed(2);
      parts.push(`<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${pr.toFixed(2)}" fill="${col}" opacity="${op}"/>`);
    }
  }

  parts.push(
    `<g transform="translate(${CX} ${CY})">` +
      `<g class="orbit-ring">` +
        `<ellipse cx="0" cy="0" rx="46" ry="22" fill="none" stroke="#93c5fd" stroke-opacity="0.24" stroke-width="1" stroke-dasharray="6 4"/>` +
        `<ellipse cx="0" cy="0" rx="25" ry="12" fill="none" stroke="#bfdbfe" stroke-opacity="0.32" stroke-width="1"/>` +
      `</g>` +
      `<circle class="core-glow" cx="0" cy="0" r="14" fill="url(#starGlowCool)"/>` +
      `<circle cx="0" cy="0" r="3.4" fill="#f8fafc"/>` +
    `</g>`
  );

  const langToArm = new Map();
  topLangs.forEach((l, idx) => langToArm.set(l.name, idx % numArms));

  const sortedRepos = [...repos].sort((a, b) => {
    const aIsProfile = a.name.toLowerCase() === username.toLowerCase() ? 1 : 0;
    const bIsProfile = b.name.toLowerCase() === username.toLowerCase() ? 1 : 0;
    if (aIsProfile !== bIsProfile) return aIsProfile - bIsProfile;
    if (b.stargazers_count !== a.stargazers_count) return b.stargazers_count - a.stargazers_count;
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });

  const slotAnchors = [
    { r: 84, thetaOffset: 0.25 },
    { r: 96, thetaOffset: 1.55 },
    { r: 108, thetaOffset: 2.75 },
    { r: 118, thetaOffset: 3.85 },
    { r: 104, thetaOffset: 4.95 },
    { r: 136, thetaOffset: 0.9 },
    { r: 142, thetaOffset: 2.2 },
    { r: 130, thetaOffset: 4.35 },
  ];

  const labeledCount = Math.min(5, sortedRepos.length);
  const placedLabels = [];
  const labelSvgParts = [];

  sortedRepos.forEach((repo, idx) => {
    const lang = repo.language || (topLangs[0]?.name ?? "TypeScript");
    const armIdx = langToArm.has(lang) ? langToArm.get(lang) : idx % numArms;
    const baseAngle = armIdx * ((Math.PI * 2) / numArms) + 0.4;
    const slot = slotAnchors[idx % slotAnchors.length];
    const theta = baseAngle + slot.thetaOffset * 0.55;
    const r = slot.r + (idx >= slotAnchors.length ? 22 : 0);
    const pt = projectGalaxyPoint(r, theta, CX, CY);
    const x = Math.max(295, Math.min(W - 125, pt.x));
    const y = Math.max(36, Math.min(H - 36, pt.y));
    const col = langColor(lang);
    const stars = repo.stargazers_count;

    if (stars > 0) {
      const glowR = 16 + Math.min(stars, 8) * 2;
      const coreR = 4.6 + Math.min(stars, 8) * 0.6;
      parts.push(`<g class="hero-star">`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${glowR}" fill="url(#starGlowWarm)"/>`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(coreR + 3.2).toFixed(1)}" fill="none" stroke="${col}" stroke-opacity="0.48" stroke-width="1"/>`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${coreR.toFixed(1)}" fill="${col}"/>`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#fffbeb"/>`);
      parts.push(`</g>`);
    } else {
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${col}" opacity="0.18"/>`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${col}"/>`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.1" fill="#f8fafc"/>`);
    }

    if (idx < labeledCount) {
      const isRight = x >= CX;
      const anchor = isRight ? "start" : "end";
      let lx = x + (isRight ? 10 : -10);
      let ly = y + (y >= CY ? 4 : -2);
      if (Math.abs(ly - CY) < 20 && Math.abs(lx - CX) < 95) {
        ly = y >= CY ? CY + 24 : CY - 22;
      }
      for (const prev of placedLabels) {
        if (Math.abs(ly - prev.y) < 18 && Math.abs(lx - prev.x) < 140) {
          ly += ly >= prev.y ? 18 : -18;
        }
      }
      ly = Math.max(26, Math.min(H - 22, ly));
      placedLabels.push({ x: lx, y: ly });
      const starBadgeCol = stars > 0 ? "#fbbf24" : "#94a3b8";
      labelSvgParts.push(
        `<text class="arm-row arm-${Math.min(3, idx)}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" paint-order="stroke" stroke="#080d1a" stroke-width="3" stroke-linejoin="round" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11" font-weight="600">` +
          `<tspan fill="#e2e8f0">${escXml(repo.name)}</tspan>` +
          `<tspan fill="${starBadgeCol}"> &#9733; ${stars}</tspan>` +
        `</text>`
      );
    }
  });
  parts.push(`</g>`);
  parts.push(...labelSvgParts);

  const fontSans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
  parts.push(`<g font-family="${fontSans}">`);
  parts.push(`<text x="44" y="50" font-size="10" font-weight="700" letter-spacing="2.2" fill="#94a3b8">REPO GALAXY</text>`);
  parts.push(`<text x="44" y="84" font-size="27" font-weight="800" fill="#f8fafc">@${escXml(username)}</text>`);
  parts.push(`<text x="44" y="109" font-size="12" font-weight="500" fill="#cbd5e1">${totalStars} stars &#183; ${repoCount} repositories</text>`);
  parts.push(`<text x="44" y="130" font-size="11" fill="#94a3b8">Each star is a repository, sized by its stars.</text>`);

  parts.push(`<text x="44" y="212" font-size="10" font-weight="700" letter-spacing="2" fill="#94a3b8">ARMS</text>`);
  topLangs.slice(0, 4).forEach((lang, i) => {
    const rowY = 238 + i * 24;
    parts.push(`<g class="arm-row arm-${i}">`);
    parts.push(`<circle cx="50" cy="${rowY - 4}" r="4.5" fill="${lang.color}"/>`);
    parts.push(`<text x="64" y="${rowY}" font-size="12" font-weight="600" fill="#e2e8f0">${escXml(lang.name)}</text>`);
    parts.push(`<text x="216" y="${rowY}" text-anchor="end" font-size="12" font-weight="500" fill="#94a3b8">${lang.pct}%</text>`);
    parts.push(`</g>`);
  });
  parts.push(`</g>`);

  parts.push(`</g>`);
  parts.push(`</svg>`);
  return parts.join("\n");
}

function renderProjectsHeaderSvg(projectCount) {
  const W = 900;
  const H = 50;
  const fontMono = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Projects list header">
  <style>
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0.15; }
    }
    .term-cursor { animation: cursorBlink 0.9s step-end 5 both; }
    @media (prefers-reduced-motion: reduce) {
      .term-cursor { animation: none !important; opacity: 1 !important; }
    }
  </style>
  <defs>
    <linearGradient id="hdrBg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#080d1a"/>
      <stop offset="75%" stop-color="#131836"/>
      <stop offset="100%" stop-color="#0b1020"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12" fill="url(#hdrBg)" stroke="#1e2942" stroke-width="1"/>
  <g font-family="${fontMono}" font-size="11">
    <text x="24" y="29" font-weight="700" letter-spacing="2.2" fill="#94a3b8">PROJECTS.LIST</text>
    <text x="172" y="29" fill="#94a3b8">./projects.sh --all</text>
    <rect class="term-cursor" x="304" y="19" width="6" height="12" rx="1" fill="#60a5fa"/>
    <text x="${W - 24}" y="29" text-anchor="end" fill="#94a3b8">${projectCount} projects</text>
  </g>
</svg>`;
}

function renderProjectCardSvg(repo, nowMs, idx = 0) {
  const W = 442;
  const H = 144;
  const col = langColor(repo.primaryLang);
  const descLines = wrapText(repo.description, 44, 2);
  const updated = relativeTime(repo.updated_at, nowMs);
  const langLabel = repo.primaryLang || "Repository";
  const pillW = Math.max(46, langLabel.length * 6.5 + 18);
  const ringCx = W - 48;
  const ringCy = 84;
  const ringR = 23;
  const circ = 2 * Math.PI * ringR;
  const pct = Math.max(0, Math.min(100, repo.primaryLangPct));
  const offset = circ * (1 - pct / 100);
  const delay = (0.08 + idx * 0.12).toFixed(2);
  const startOffset = (offset + (circ - offset) * 0.25).toFixed(2);
  const fontSans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
  const fontMono = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escXml(repo.name)} project card">
  <style>
    @keyframes ringSweep {
      0% { stroke-dashoffset: ${startOffset}; }
      100% { stroke-dashoffset: ${offset.toFixed(2)}; }
    }
    @keyframes dotPulse {
      0%, 100% { opacity: 0.7; }
      50% { opacity: 1; }
    }
    .ring-arc {
      animation: ringSweep 0.9s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s both;
    }
    .status-dot {
      animation: dotPulse 1.4s ease-in-out ${delay}s 3 both;
    }
    @media (prefers-reduced-motion: reduce) {
      .ring-arc, .status-dot { animation: none !important; }
    }
  </style>
  <defs>
    <radialGradient id="cardNebula" cx="85%" cy="15%" r="65%">
      <stop offset="0%" stop-color="#312e81" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0b1121" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12" fill="#0c1324" stroke="#1e2942" stroke-width="1"/>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12" fill="url(#cardNebula)"/>
  <circle class="status-dot" cx="18" cy="15" r="2.8" fill="${col}"/>
  <text x="28" y="19" font-family="${fontMono}" font-size="10.5" fill="#94a3b8">${escXml(repo.name)}</text>
  <line x1="1" y1="29" x2="${W - 1}" y2="29" stroke="#172036" stroke-width="1"/>
  <text x="20" y="54" font-family="${fontSans}" font-size="17" font-weight="700" fill="#f8fafc">${escXml(repo.name)}</text>
  ${descLines
    .map(
      (line, li) =>
        `<text x="20" y="${73 + li * 14}" font-family="${fontSans}" font-size="11" fill="#94a3b8">${escXml(line)}</text>`
    )
    .join("\n  ")}
  <rect x="20" y="96" width="${pillW.toFixed(0)}" height="18" rx="5" fill="#151f36" stroke="#263554" stroke-width="1"/>
  <text x="${(20 + pillW / 2).toFixed(1)}" y="108" text-anchor="middle" font-family="${fontSans}" font-size="10" font-weight="600" fill="#cbd5e1">${escXml(langLabel)}</text>
  <text x="20" y="130" font-family="${fontSans}" font-size="10.5" fill="#94a3b8">&#9733; ${repo.stargazers_count} &#183; updated ${escXml(updated)}</text>
  <circle cx="${ringCx}" cy="${ringCy}" r="${ringR}" fill="none" stroke="#1e293b" stroke-width="4.5"/>
  <circle class="ring-arc" cx="${ringCx}" cy="${ringCy}" r="${ringR}" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 ${ringCx} ${ringCy})"/>
  <text x="${ringCx}" y="${ringCy}" text-anchor="middle" dominant-baseline="central" font-family="${fontSans}" font-size="11" font-weight="700" fill="#f8fafc">${pct}%</text>
</svg>`;
}

function replaceBlock(content, markerName, newInner) {
  const startTag = `<!-- ${markerName}:START -->`;
  const endTag = `<!-- ${markerName}:END -->`;
  const startIdx = content.indexOf(startTag);
  const endIdx = content.indexOf(endTag);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Missing ${startTag} / ${endTag} markers in README.md`);
  }
  return (
    content.slice(0, startIdx + startTag.length) +
    "\n" +
    newInner.trim() +
    "\n" +
    content.slice(endIdx)
  );
}

async function main() {
  const nowMs = Date.now();
  let cache = {};
  if (fs.existsSync(CACHE_PATH)) {
    try {
      cache = JSON.parse(fs.readFileSync(CACHE_PATH, "utf8"));
    } catch {
      cache = {};
    }
  }

  let user;
  let reposRaw;
  try {
    [user, reposRaw] = await Promise.all([
      ghJson(`https://api.github.com/users/${USERNAME}`),
      ghJson(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`),
    ]);
    cache._user = user;
    cache._repos = reposRaw;
  } catch (err) {
    if (cache._user && cache._repos) {
      console.warn(`Using cached GitHub profile/repos due to API error: ${err.message}`);
      user = cache._user;
      reposRaw = cache._repos;
    } else {
      throw err;
    }
  }
  const contribs = await fetchContributions(USERNAME);

  const repos = reposRaw.filter((r) => !r.fork);
  const langTotals = {};
  const repoLangMap = new Map();
  cache._langs = cache._langs || {};

  for (const repo of repos) {
    const cached = cache._langs[repo.name];
    let langs;
    if (cached && cached.pushed_at === repo.pushed_at && cached.langs) {
      langs = cached.langs;
    } else if (!repo.language && repo.size === 0) {
      langs = {};
      cache._langs[repo.name] = { pushed_at: repo.pushed_at, langs };
    } else {
      try {
        langs = await ghJson(repo.languages_url);
        cache._langs[repo.name] = { pushed_at: repo.pushed_at, langs };
      } catch (err) {
        if (cached?.langs) {
          langs = cached.langs;
        } else if (repo.language) {
          langs = { [repo.language]: Math.max(1, repo.size || 1) };
        } else {
          langs = {};
        }
      }
    }
    repoLangMap.set(repo.name, langs);
    for (const [lang, bytes] of Object.entries(langs)) {
      langTotals[lang] = (langTotals[lang] || 0) + bytes;
    }
  }
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), "utf8");

  const totalBytes = Object.values(langTotals).reduce((a, b) => a + b, 0) || 1;
  const topLangs = Object.entries(langTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({
      name,
      bytes,
      pct: Math.round((bytes / totalBytes) * 100),
      color: langColor(name),
    }));

  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  const featuredRepos = repos
    .filter((r) => r.name.toLowerCase() !== USERNAME.toLowerCase())
    .sort((a, b) => {
      if (b.stargazers_count !== a.stargazers_count) return b.stargazers_count - a.stargazers_count;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    })
    .slice(0, 4)
    .map((repo) => {
      const langs = repoLangMap.get(repo.name) || {};
      const entries = Object.entries(langs).sort((a, b) => b[1] - a[1]);
      const sum = entries.reduce((s, [, v]) => s + v, 0);
      const primaryLang = repo.language || entries[0]?.[0] || "Code";
      const primaryBytes = langs[primaryLang] ?? entries[0]?.[1] ?? 0;
      const primaryLangPct = sum > 0 ? Math.round((primaryBytes / sum) * 100) : 100;
      return { ...repo, primaryLang, primaryLangPct };
    });

  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const legacyListPath = path.join(ASSETS_DIR, "projects-list.svg");
  if (fs.existsSync(legacyListPath)) fs.unlinkSync(legacyListPath);

  fs.writeFileSync(
    path.join(ASSETS_DIR, "repo-galaxy.svg"),
    renderRepoGalaxySvg({
      username: USERNAME,
      totalStars,
      repoCount: user.public_repos ?? repos.length,
      topLangs,
      repos,
    }),
    "utf8"
  );
  fs.writeFileSync(
    path.join(ASSETS_DIR, "projects-header.svg"),
    renderProjectsHeaderSvg(featuredRepos.length),
    "utf8"
  );
  featuredRepos.forEach((repo, i) => {
    fs.writeFileSync(
      path.join(ASSETS_DIR, `project-${i}.svg`),
      renderProjectCardSvg(repo, nowMs, i),
      "utf8"
    );
  });

  const repoCount = user.public_repos ?? repos.length;
  const followers = user.followers ?? 0;

  const galaxyBlock = `<p align="center">
  <a href="https://github.com/${USERNAME}?tab=repositories">
    <img src="./assets/repo-galaxy.svg" alt="Repo Galaxy for @${USERNAME}" width="100%" />
  </a>
</p>

<p align="center">
  <strong>${repoCount}</strong> public repositories, <strong>${totalStars}</strong> stars, <strong>${contribs.totalContributions}</strong> contributions in the last year, a longest streak of <strong>${contribs.longestStreak}</strong> days and <strong>${followers}</strong> followers.
</p>`;

  const rows = [];
  for (let i = 0; i < featuredRepos.length; i += 2) {
    const pair = featuredRepos
      .slice(i, i + 2)
      .map(
        (r, offset) =>
          `<a href="${r.html_url}"><img src="./assets/project-${i + offset}.svg" alt="${escXml(r.name)} (${r.primaryLang}, ${r.stargazers_count} stars)" width="49%" /></a>`
      )
      .join("\n  ");
    rows.push(`<p align="center">\n  ${pair}\n</p>`);
  }

  const brightestBlock = `<p align="center">
  <a href="https://github.com/${USERNAME}?tab=repositories">
    <img src="./assets/projects-header.svg" alt="PROJECTS.LIST" width="100%" />
  </a>
</p>

${rows.join("\n\n")}`;

  let readme = fs.readFileSync(README_PATH, "utf8");
  readme = replaceBlock(readme, "REPO-GALAXY", galaxyBlock);
  readme = replaceBlock(readme, "BRIGHTEST-STARS", brightestBlock);
  fs.writeFileSync(README_PATH, readme, "utf8");

  console.log(
    `Generated README + clickable SVGs for @${USERNAME}: ${repoCount} repos, ${totalStars} stars, ${contribs.totalContributions} contribs, ${contribs.longestStreak}d streak`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import fs from "node:fs";
import path from "node:path";

const USERNAME = process.env.GH_USERNAME || "drakwonderland";
const TOKEN = process.env.GITHUB_TOKEN || "";
const SUBTITLE = process.env.README_SUBTITLE || "Frontend or full-stack engineer";
const ROOT = path.resolve(import.meta.dirname, "..");
const ASSETS_DIR = path.join(ROOT, "assets");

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

  // Ambient cosmic nebula centered on the spiral core
  parts.push(`<ellipse cx="${CX}" cy="${CY}" rx="250" ry="155" fill="url(#nebulaCore)"/>`);

  // Background starfield
  const starPalette = ["#cbd5e1", "#93c5fd", "#fde68a", "#e2e8f0"];
  for (let i = 0; i < 165; i++) {
    const sx = 240 + rng() * (W - 255);
    const sy = 14 + rng() * (H - 28);
    const sr = 0.45 + rng() * 0.95;
    const op = (0.14 + rng() * 0.42).toFixed(2);
    const col = starPalette[Math.floor(rng() * starPalette.length)];
    parts.push(`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="${col}" opacity="${op}"/>`);
  }

  // Spiral arm dust particles colored by top languages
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

  // Subtle orbital ellipses around galactic core
  parts.push(
    `<g transform="translate(${CX} ${CY}) rotate(-14)">` +
      `<ellipse cx="0" cy="0" rx="46" ry="22" fill="none" stroke="#93c5fd" stroke-opacity="0.16" stroke-width="0.9"/>` +
      `<ellipse cx="0" cy="0" rx="25" ry="12" fill="none" stroke="#bfdbfe" stroke-opacity="0.24" stroke-width="0.9"/>` +
      `<circle cx="0" cy="0" r="14" fill="url(#starGlowCool)"/>` +
      `<circle cx="0" cy="0" r="3.4" fill="#f8fafc"/>` +
    `</g>`
  );

  // Place repository stars along their language arm
  const langToArm = new Map();
  topLangs.forEach((l, idx) => langToArm.set(l.name, idx % numArms));

  const sortedRepos = [...repos].sort((a, b) => {
    if (b.stargazers_count !== a.stargazers_count) return b.stargazers_count - a.stargazers_count;
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });

  // Curated radial slots spaced outward from the galactic core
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
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${glowR}" fill="url(#starGlowWarm)"/>`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(coreR + 3.2).toFixed(1)}" fill="none" stroke="${col}" stroke-opacity="0.48" stroke-width="1"/>`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${coreR.toFixed(1)}" fill="${col}"/>`);
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#fffbeb"/>`);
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
      // Avoid crossing the galactic core or colliding with another label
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
      parts.push(
        `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" paint-order="stroke" stroke="#080d1a" stroke-width="3" stroke-linejoin="round" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="11" font-weight="600">` +
          `<tspan fill="#e2e8f0">${escXml(repo.name)}</tspan>` +
          `<tspan fill="${starBadgeCol}"> &#9733; ${stars}</tspan>` +
        `</text>`
      );
    }
  });

  // Left information column
  const fontSans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
  parts.push(`<g font-family="${fontSans}">`);
  parts.push(`<text x="44" y="50" font-size="10" font-weight="700" letter-spacing="2.2" fill="#94a3b8">REPO GALAXY</text>`);
  parts.push(`<text x="44" y="84" font-size="27" font-weight="800" fill="#f8fafc">@${escXml(username)}</text>`);
  parts.push(`<text x="44" y="109" font-size="12" font-weight="500" fill="#cbd5e1">${totalStars} stars &#183; ${repoCount} repositories</text>`);
  parts.push(`<text x="44" y="130" font-size="11" fill="#94a3b8">Each star is a repository, sized by its stars.</text>`);

  parts.push(`<text x="44" y="212" font-size="10" font-weight="700" letter-spacing="2" fill="#94a3b8">ARMS</text>`);
  topLangs.slice(0, 4).forEach((lang, i) => {
    const rowY = 238 + i * 24;
    parts.push(`<circle cx="50" cy="${rowY - 4}" r="4.5" fill="${lang.color}"/>`);
    parts.push(`<text x="64" y="${rowY}" font-size="12" font-weight="600" fill="#e2e8f0">${escXml(lang.name)}</text>`);
    parts.push(`<text x="216" y="${rowY}" text-anchor="end" font-size="12" font-weight="500" fill="#94a3b8">${lang.pct}%</text>`);
  });
  parts.push(`</g>`);

  parts.push(`</g>`);
  parts.push(`</svg>`);
  return parts.join("\n");
}

function renderProjectsListSvg(data) {
  const { featuredRepos, nowMs } = data;
  const W = 900;
  const headerH = 54;
  const padX = 28;
  const gapX = 20;
  const gapY = 16;
  const cardW = 412;
  const cardH = 138;
  const rows = Math.max(1, Math.ceil(featuredRepos.length / 2));
  const H = headerH + 18 + rows * cardH + (rows - 1) * gapY + 22;

  const fontSans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
  const fontMono = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Brightest stars projects list">`
  );
  parts.push(`<defs>
    <linearGradient id="projBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#080d1a"/>
      <stop offset="100%" stop-color="#0b1020"/>
    </linearGradient>
    <radialGradient id="projNebula" cx="72%" cy="18%" r="55%">
      <stop offset="0%" stop-color="#4338ca" stop-opacity="0.22"/>
      <stop offset="50%" stop-color="#1e3a8a" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#080d1a" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="projClip"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15"/></clipPath>
  </defs>`);

  parts.push(`<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="url(#projBg)" stroke="#1e2942" stroke-width="1"/>`);
  parts.push(`<g clip-path="url(#projClip)">`);
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#projNebula)"/>`);

  // Header bar
  parts.push(`<g font-family="${fontMono}" font-size="11">`);
  parts.push(`<text x="30" y="34" font-weight="700" letter-spacing="2.2" fill="#94a3b8">PROJECTS.LIST</text>`);
  parts.push(`<text x="176" y="34" fill="#94a3b8">./projects.sh --all</text>`);
  parts.push(`<text x="${W - 30}" y="34" text-anchor="end" fill="#94a3b8">${featuredRepos.length} projects</text>`);
  parts.push(`</g>`);
  parts.push(`<line x1="28" y1="${headerH}" x2="${W - 28}" y2="${headerH}" stroke="#1e293b" stroke-width="1"/>`);

  // 2-column project cards
  featuredRepos.forEach((repo, i) => {
    const colIdx = i % 2;
    const rowIdx = Math.floor(i / 2);
    const x = padX + colIdx * (cardW + gapX);
    const y = headerH + 18 + rowIdx * (cardH + gapY);
    const col = langColor(repo.primaryLang);
    const descLines = wrapText(repo.description, 42, 2);
    const updated = relativeTime(repo.updated_at, nowMs);

    parts.push(`<g>`);
    parts.push(`<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="10" fill="#0d1527" fill-opacity="0.88" stroke="#1e293b" stroke-width="1"/>`);

    // Card mini header
    parts.push(`<circle cx="${x + 16}" cy="${y + 13}" r="2.6" fill="${col}"/>`);
    parts.push(`<text x="${x + 25}" y="${y + 17}" font-family="${fontMono}" font-size="10" fill="#94a3b8">${escXml(repo.name)}</text>`);
    parts.push(`<line x1="${x}" y1="${y + 26}" x2="${x + cardW}" y2="${y + 26}" stroke="#172036" stroke-width="1"/>`);

    // Repo name & description
    parts.push(`<text x="${x + 18}" y="${y + 50}" font-family="${fontSans}" font-size="16" font-weight="700" fill="#f8fafc">${escXml(repo.name)}</text>`);
    descLines.forEach((line, li) => {
      parts.push(`<text x="${x + 18}" y="${y + 68 + li * 14}" font-family="${fontSans}" font-size="11" fill="#94a3b8">${escXml(line)}</text>`);
    });

    // Primary language badge
    const langLabel = repo.primaryLang || "Repository";
    const pillW = Math.max(44, langLabel.length * 6.5 + 18);
    const pillY = y + 92;
    parts.push(`<rect x="${x + 18}" y="${pillY}" width="${pillW.toFixed(0)}" height="18" rx="5" fill="#151f36" stroke="#263554" stroke-width="1"/>`);
    parts.push(`<text x="${x + 18 + pillW / 2}" y="${pillY + 12}" text-anchor="middle" font-family="${fontSans}" font-size="10" font-weight="600" fill="#cbd5e1">${escXml(langLabel)}</text>`);

    // Footer stars + updated
    parts.push(`<text x="${x + 18}" y="${y + 125}" font-family="${fontSans}" font-size="10" fill="#94a3b8">&#9733; ${repo.stargazers_count} &#183; updated ${escXml(updated)}</text>`);

    // Right-side circular language share ring
    const ringCx = x + cardW - 48;
    const ringCy = y + 82;
    const ringR = 23;
    const circ = 2 * Math.PI * ringR;
    const pct = Math.max(0, Math.min(100, repo.primaryLangPct));
    const offset = circ * (1 - pct / 100);
    parts.push(`<circle cx="${ringCx}" cy="${ringCy}" r="${ringR}" fill="none" stroke="#1e293b" stroke-width="4.5"/>`);
    parts.push(
      `<circle cx="${ringCx}" cy="${ringCy}" r="${ringR}" fill="none" stroke="${col}" stroke-width="4.5" ` +
        `stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" ` +
        `transform="rotate(-90 ${ringCx} ${ringCy})"/>`
    );
    parts.push(`<text x="${ringCx}" y="${ringCy}" text-anchor="middle" dominant-baseline="central" font-family="${fontSans}" font-size="11" font-weight="700" fill="#f8fafc">${pct}%</text>`);

    parts.push(`</g>`);
  });

  parts.push(`</g>`);
  parts.push(`</svg>`);
  return parts.join("\n");
}

function renderReadme({ displayName, subtitle, repoCount, totalStars, totalContributions, longestStreak, followers }) {
  return `<h1 align="center">${displayName}</h1>

<p align="center">${subtitle}</p>

<p align="center">
  <img src="./assets/repo-galaxy.svg" alt="Repo Galaxy for @${USERNAME}" width="100%" />
</p>

<p align="center">
  <strong>${repoCount}</strong> public repositories, <strong>${totalStars}</strong> stars, <strong>${totalContributions}</strong> contributions in the last year, a longest streak of <strong>${longestStreak}</strong> days and <strong>${followers}</strong> followers.
</p>

## Brightest stars

<p align="center">
  <img src="./assets/projects-list.svg" alt="Brightest stars projects list" width="100%" />
</p>
`;
}

async function main() {
  const nowMs = Date.now();
  const [user, reposRaw, contribs] = await Promise.all([
    ghJson(`https://api.github.com/users/${USERNAME}`),
    ghJson(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`),
    fetchContributions(USERNAME),
  ]);

  const repos = reposRaw.filter((r) => !r.fork);
  const langTotals = {};
  const repoLangMap = new Map();

  for (const repo of repos) {
    const langs = await ghJson(repo.languages_url);
    repoLangMap.set(repo.name, langs);
    for (const [lang, bytes] of Object.entries(langs)) {
      langTotals[lang] = (langTotals[lang] || 0) + bytes;
    }
  }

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

  // Featured top 4 projects (excluding profile repo itself unless needed)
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
      return {
        ...repo,
        primaryLang,
        primaryLangPct,
      };
    });

  fs.mkdirSync(ASSETS_DIR, { recursive: true });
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
    path.join(ASSETS_DIR, "projects-list.svg"),
    renderProjectsListSvg({ featuredRepos, nowMs }),
    "utf8"
  );
  fs.writeFileSync(
    path.join(ROOT, "README.md"),
    renderReadme({
      displayName: user.name || USERNAME,
      subtitle: SUBTITLE,
      repoCount: user.public_repos ?? repos.length,
      totalStars,
      totalContributions: contribs.totalContributions,
      longestStreak: contribs.longestStreak,
      followers: user.followers ?? 0,
    }),
    "utf8"
  );

  console.log(
    `Generated README + SVGs for @${USERNAME}: ${user.public_repos} repos, ${totalStars} stars, ${contribs.totalContributions} contribs, ${contribs.longestStreak}d streak`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

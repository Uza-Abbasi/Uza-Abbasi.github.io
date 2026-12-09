// Shared site behaviour: theme toggle + gallery rendering from data/charts.json.
(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  if (saved) root.dataset.theme = saved;
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".theme-toggle");
    if (!btn) return;
    const dark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    localStorage.setItem("theme", root.dataset.theme);
  });
})();

const TOPICS = {
  "premier-league": { label: "Premier League", color: "var(--tag-pl)" },
  nba: { label: "NBA", color: "var(--tag-nba)" },
  f1: { label: "Formula 1", color: "var(--tag-f1)" },
  finance: { label: "Finance & geopolitics", color: "var(--tag-fin)" },
};

// Decorative card thumbnail: a small abstract line in the topic colour.
function thumbSvg(seed, color) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pts = [];
  let y = 70;
  for (let i = 0; i <= 12; i++) {
    h = (h * 1103515245 + 12345) >>> 0;
    y = Math.max(25, Math.min(120, y + ((h % 41) - 20)));
    pts.push(`${(i / 12) * 300},${y}`);
  }
  return `<svg viewBox="0 0 300 150" preserveAspectRatio="none" aria-hidden="true">
    <line x1="0" y1="120" x2="300" y2="120" stroke="var(--grid)" stroke-width="1"/>
    <polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="2"
      stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

async function renderGallery() {
  const grid = document.getElementById("gallery");
  if (!grid) return;
  const { charts } = await (await fetch("data/charts.json", { cache: "no-store" })).json();
  const filters = document.getElementById("filters");
  let active = "all";

  if (!charts.length) {
    filters.hidden = true;
    grid.outerHTML = '<p class="empty">The first pieces are in the works. Check back soon.</p>';
    return;
  }

  const draw = () => {
    grid.innerHTML = charts
      .filter((c) => active === "all" || c.topic === active)
      .map((c) => {
        const t = TOPICS[c.topic] || { label: c.topic, color: "var(--accent)" };
        const live = c.status === "live";
        const status = live && c.updated ? `Updated ${fmtDate(c.updated)}` : "Coming soon";
        const tag = live ? "a" : "div";
        const href = live ? ` href="charts/${c.slug}/"` : "";
        return `<${tag} class="card${live ? "" : " planned"}"${href}>
          <span class="thumb">${c.thumb ? `<img src="${c.thumb}" alt="" loading="lazy">` : thumbSvg(c.slug, t.color)}</span>
          <div class="body">
            <div class="meta"><span class="tag" style="--tag-color:${t.color}">${t.label}</span></div>
            <h3>${c.title}</h3>
            <p>${c.summary}</p>
            <div class="meta"><span class="pill">${status}</span></div>
          </div>
        </${tag}>`;
      })
      .join("");
  };

  const topics = ["all", ...Object.keys(TOPICS)];
  filters.innerHTML = topics
    .map((k) => `<button class="filter" data-topic="${k}" aria-pressed="${k === "all"}">${k === "all" ? "All" : TOPICS[k].label}</button>`)
    .join("");
  filters.addEventListener("click", (e) => {
    const b = e.target.closest(".filter");
    if (!b) return;
    active = b.dataset.topic;
    filters.querySelectorAll(".filter").forEach((x) => x.setAttribute("aria-pressed", x === b));
    draw();
  });
  draw();
}
renderGallery();

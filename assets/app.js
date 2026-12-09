/*!
 * app.js — Packcheck 화면. 셈은 packcheck.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, SIGNALS, findingTitle, findingItems, toCsv, VERSION, RULE_DATE } from "./packcheck.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let sevFilter = "all";
let fileFilter = "all";

const T = {
  ko: {
    ready: (s) => `선언 ${NF.format(s.declared)}개 · 실제 ${NF.format(s.files)}개 · 어긋난 곳 ${NF.format(s.findings)}곳`,
    empty: "두 칸을 기다리는 중입니다.",
    noDoc: "점검할 패키지가 없습니다.",
    badEmpty: "manifest 가 비어 있습니다. 파일 본문을 붙여넣어 주세요.",
    badJson: (m) => `manifest 를 JSON 으로 읽지 못했습니다${m ? ` — ${m}` : ""}. 쉼표·따옴표를 확인해 주세요.`,
    badObject: "manifest 는 { } 로 시작하는 객체여야 합니다.",
    badTree: "파일 목록이 비어 있습니다. 한 줄에 경로 하나씩 붙여넣어 주세요.",
    band: { ready: "내보내도 되는 상태 — 남은 것은 사람 확인", partial: "어긋난 곳 있음 — 순서대로 고치세요", poor: "먼저 고칠 곳 많음 — 높은 등급부터" },
    scoreNote: (v) => `규칙 ${v}`,
    signalsNote: (n) => `${n} / 8 신호 통과`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "어긋난 곳을 찾지 못했습니다. 남은 것은 사람이 열어 보는 몫입니다.",
    short: { declared: "누락", undeclared: "미선언", meta: "요건", entry: "진입점", secrets: "비밀", names: "이름", weight: "무게", docs: "설명" },
    names: {
      declared: "선언한 파일이 없음", undeclared: "선언하지 않은 파일", meta: "제출 메타 요건", entry: "진입점과 형식",
      secrets: "비밀값·개인정보 흔적", names: "파일 이름 위생", weight: "무게·남은 파일", docs: "설명·사용 예·라이선스",
    },
    ev: {
      declared: (v) => `${v.count}개를 적었지만 폴더에 없습니다`,
      undeclared: (v) => `${v.count}개가 폴더에 있지만 manifest 에 없습니다`,
      meta: (v) => `${v.count}개 항목이 요건과 다릅니다`,
      entry: (v) => (v.count ? `${v.count}개 항목이 어긋났습니다` : "진입점은 요건에 맞습니다"),
      secrets: (v) => `${v.count}개가 비밀값으로 보입니다`,
      names: (v) => `${v.count}개 경로에 손볼 곳이 있습니다`,
      weight: (v) => `${v.count}개가 무게·찌꺼기 신호에 걸렸습니다`,
      docs: (v) => `${v.count}개 항목이 비었습니다`,
    },
    next: {
      declared: "적은 경로를 지우거나, 그 파일을 실제로 만들어 넣습니다. 오타·대소문자 차이를 먼저 확인하세요.",
      undeclared: "폴더에만 있는 파일을 manifest 의 files 에 넣거나, 필요 없는 파일을 뺍니다. 둘 중 하나를 고르면 됩니다.",
      meta: "이름·버전·설명·태그를 제출 양식에 맞춥니다. 이름은 소문자와 하이픈, 버전은 x.y.z 세 자리입니다.",
      entry: "entry 가 files 안에 있고 실제로 있는지 확인합니다. 실행할 파일이 아니라 설명 문서를 가리키게 하세요.",
      secrets: "비밀값 파일을 패키지에서 빼고 .gitignore 에 넣습니다. 이미 올렸다면 키를 바꾸는 것이 먼저입니다.",
      names: "공백·한글·특수문자를 하이픈·영문으로 바꿉니다. 대소문자만 다른 이름은 하나로 합칩니다.",
      weight: "node_modules·dist·캐시 폴더를 빼고, 큰 미디어는 저장소 밖 링크로 바꿉니다.",
      docs: "README·LICENSE·사용 예·CHANGELOG 를 넣고 files 에 적습니다. 사용 예는 3줄이면 충분합니다.",
    },
    findNote: (n) => `${n}건`,
    foldersNote: (n) => `${n}개 폴더`,
    tableEmpty: "표시할 파일이 없습니다.",
    verdict: { ok: "맞음", missing: "없음", extra: "미선언" },
    checksNote: (ok, total) => `${ok} / ${total} 통과`,
    check: { ok: "통과", warn: "손볼 곳", bad: "비었음" },
    tableHead: ["경로", "선언", "실재", "판정"],
    fixLost: (v) => `−${v.toFixed(1)}점`,
    fixNote: (n) => `확인 ${n}건`,
    fixEmpty: "고칠 곳이 없습니다. 내보내기 전에 README 한 번만 읽어 보세요.",
    report: (r) => {
      const s = r.stats;
      const lines = [];
      lines.push(`manifest 「${s.name} ${s.version}」의 선언 파일 ${NF.format(s.declared)}개와 실제 파일 ${NF.format(s.files)}개를 규칙 ${r.ruleDate} 기준 여덟 신호로 점검했습니다.`);
      lines.push(`점수는 ${r.score.toFixed(1)}점(${r.grade})입니다. 점수는 걸린 항목의 심각도 합이며, 패키지 품질의 판정이 아닙니다.`);
      const failed = SIGNALS.filter((x) => r.signals[x.key].score < x.max * 0.9).map((x) => T.ko.names[x.key]);
      if (failed.length) lines.push(`기준을 넘긴 신호는 ${failed.join(", ")}입니다.`);
      else lines.push("여덟 신호 모두 기준 안에 있습니다.");
      for (const f of r.findings.slice(0, 3)) {
        const items = findingItems(f, "ko").slice(0, 2).join(" / ");
        lines.push(`${T.ko.names[f.signal]} — ${findingTitle(f.code, "ko")} ${f.count}건${items ? `: ${items}` : ""}.`);
      }
      lines.push(`선언했지만 없는 파일 ${NF.format(s.missing)}개, 실재하지만 선언하지 않은 파일 ${NF.format(s.extra)}개를 대조표에 적었습니다.`);
      lines.push("이 도구는 파일 내용을 열지 않으므로 비밀값의 실제 유무·취약점·동작은 확인하지 않았습니다. 내보내기 전에 사람이 한 번 더 엽니다.");
      return lines;
    },
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 직접 선택해 주세요.",
    savedMd: "Markdown 파일을 만들었습니다.",
    savedCsv: "CSV 파일을 만들었습니다.",
    fileError: "파일을 읽지 못했습니다. 형식을 확인해 주세요.",
    fileBig: "파일이 5MB를 넘습니다. 파일 목록만 붙여넣어 주세요.",
    manifestOk: "manifest 를 읽었습니다.",
    treeOk: (n) => `파일 ${NF.format(n)}개를 읽었습니다.`,
    filesN: (n) => `${n}개`,
  },
  en: {
    ready: (s) => `${NF.format(s.declared)} declared · ${NF.format(s.files)} present · ${NF.format(s.findings)} to fix`,
    empty: "Waiting for both sides.",
    noDoc: "No package to check.",
    badEmpty: "The manifest is empty. Paste its body here.",
    badJson: (m) => `Could not read the manifest as JSON${m ? ` — ${m}` : ""}. Check commas and quotes.`,
    badObject: "The manifest must be an object starting with { }.",
    badTree: "The file list is empty. Paste one path per line.",
    band: { ready: "Ready to ship — what is left is a human check", partial: "Mismatches found — fix in order", poor: "Several fixes first — start with high" },
    scoreNote: (v) => `rules ${v}`,
    signalsNote: (n) => `${n} / 8 signals clear`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing out of line. What remains is for a person to open the files.",
    short: { declared: "Missing", undeclared: "Undeclared", meta: "Meta", entry: "Entry", secrets: "Secrets", names: "Names", weight: "Weight", docs: "Docs" },
    names: {
      declared: "Declared but absent", undeclared: "Present but undeclared", meta: "Submission metadata", entry: "Entry point and format",
      secrets: "Secret or personal traces", names: "File-name hygiene", weight: "Weight and leftovers", docs: "Docs, examples, licence",
    },
    ev: {
      declared: (v) => `${v.count} listed but absent from the folder`,
      undeclared: (v) => `${v.count} in the folder but not in the manifest`,
      meta: (v) => `${v.count} fields off the requirement`,
      entry: (v) => (v.count ? `${v.count} issues` : "entry point meets the requirement"),
      secrets: (v) => `${v.count} look like secrets`,
      names: (v) => `${v.count} paths need a touch-up`,
      weight: (v) => `${v.count} hit the weight signal`,
      docs: (v) => `${v.count} items missing`,
    },
    next: {
      declared: "Remove the path or add the file. Check spelling and letter case first.",
      undeclared: "Either add the file to manifest files or take it out of the folder. Pick one per file.",
      meta: "Fit name, version, description and tags to the submission form. Lowercase and hyphens for the name, x.y.z for the version.",
      entry: "Make sure entry is listed in files and exists. Point it at the instruction document, not a runtime script.",
      secrets: "Remove secret files from the package and add them to .gitignore. If they were pushed, rotate the key first.",
      names: "Replace spaces, Korean and special characters with hyphens and Latin letters. Merge case-only duplicates.",
      weight: "Drop node_modules, dist and caches; move heavy media out to a link.",
      docs: "Add README, LICENSE, an example and CHANGELOG, and list them in files. Three lines of example is enough.",
    },
    findNote: (n) => `${n}`,
    foldersNote: (n) => `${n} folders`,
    tableEmpty: "No files to show.",
    verdict: { ok: "matched", missing: "missing", extra: "undeclared" },
    checksNote: (ok, total) => `${ok} / ${total} pass`,
    check: { ok: "pass", warn: "needs work", bad: "missing" },
    tableHead: ["Path", "Declared", "Present", "Verdict"],
    fixLost: (v) => `−${v.toFixed(1)} pts`,
    fixNote: (n) => `${n} to check`,
    fixEmpty: "Nothing to fix. Read the README once before you ship.",
    report: (r) => {
      const s = r.stats;
      const lines = [];
      lines.push(`Checked ${NF.format(s.declared)} declared files against ${NF.format(s.files)} files present for manifest "${s.name} ${s.version}", against eight signals, rules ${r.ruleDate}.`);
      lines.push(`Score ${r.score.toFixed(1)} (${r.grade}). The score sums the severity of what was found; it is not a quality verdict.`);
      const failed = SIGNALS.filter((x) => r.signals[x.key].score < x.max * 0.9).map((x) => T.en.names[x.key]);
      if (failed.length) lines.push(`Signals above the line: ${failed.join(", ")}.`);
      else lines.push("All eight signals are within their lines.");
      for (const f of r.findings.slice(0, 3)) {
        const items = findingItems(f, "en").slice(0, 2).join(" / ");
        lines.push(`${T.en.names[f.signal]} — ${findingTitle(f.code, "en")} ×${f.count}${items ? `: ${items}` : ""}.`);
      }
      lines.push(`${NF.format(s.missing)} declared files are absent and ${NF.format(s.extra)} files are present without being declared; both are listed in the comparison table.`);
      lines.push("This tool never opens the files, so it cannot confirm whether a secret is real, nor spot vulnerabilities or runtime behaviour. A person opens the package once more before shipping.");
      return lines;
    },
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it.",
    savedMd: "Markdown file created.",
    savedCsv: "CSV file created.",
    fileError: "Could not read the file. Check the format.",
    fileBig: "The file is over 5 MB. Paste just the file list.",
    manifestOk: "Manifest read.",
    treeOk: (n) => `Read ${NF.format(n)} files.`,
    filesN: (n) => `${n}`,
  },
};

const t = T[EN ? "en" : "ko"];

/* ── 입력 ─────────────────────────────────────────────────────────────── */

function useSample(kind) {
  const s = sample(kind, EN ? "en" : "ko");
  $("#manifest-text").value = s.manifest;
  $("#tree-text").value = s.tree;
  run();
}

function run() {
  const manifest = $("#manifest-text").value;
  const tree = $("#tree-text").value;
  if (!manifest.trim() && !tree.trim()) {
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    return;
  }
  state = analyze(manifest, tree);
  render();
}

function renderEmpty() {
  $("#score").textContent = "—";
  $("#grade").textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#score-note").textContent = "—";
  $("#signals-note").textContent = "—";
  for (const id of ["#c-high", "#c-med", "#c-low"]) $(id).textContent = "0";
  $("#signal-bars").innerHTML = "";
  $("#checks-table tbody").innerHTML = "";
  $("#findings").innerHTML = "";
  $("#chart-body").innerHTML = "";
  $("#files-table tbody").innerHTML = "";
  $("#fix-cards").innerHTML = "";
  $("#fix-list").innerHTML = "";
  $("#report-body").innerHTML = "";
  $("#folders-note").textContent = "—";
  $("#checks-note").textContent = "—";
  for (const id of ["#k-declared", "#k-files", "#k-missing", "#k-extra"]) $(id).textContent = "0";
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r) {
      const msg = r.error === "json" ? t.badJson(r.message)
        : r.error === "empty" ? t.badEmpty
        : r.error === "object" ? t.badObject
        : r.error === "tree" ? t.badTree
        : t.noDoc;
      $("#input-status").textContent = msg;
    }
    renderEmpty();
    return;
  }
  $("#input-status").textContent = t.ready(r.stats);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const pass = SIGNALS.filter((s) => r.signals[s.key].score >= s.max * 0.9).length;
  $("#signals-note").textContent = t.signalsNote(pass);

  const sevCount = (sev) => r.findings.filter((f) => f.severity === sev).length;
  $("#c-high").textContent = String(sevCount("high"));
  $("#c-med").textContent = String(sevCount("med"));
  $("#c-low").textContent = String(sevCount("low"));

  renderBars(r);
  renderChecks(r);
  renderFindings(r);
  renderChart(r);
  renderFiles(r);
  renderFixes(r);
  renderReport(r);
}

function renderBars(r) {
  const box = $("#signal-bars");
  box.innerHTML = "";
  for (const s of SIGNALS) {
    const v = r.signals[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v.score >= s.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = t.short[s.key];
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v.score / s.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.score.toFixed(1)} · ${v.count}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderChecks(r) {
  const tb = $("#checks-table tbody");
  tb.innerHTML = "";
  let ok = 0;
  for (const c of r.checks) {
    if (c.status === "ok") ok += 1;
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = c.label;
    const td = document.createElement("td");
    td.className = c.key === "entry" || c.key === "readme" ? "mono" : "";
    td.textContent = c.value;
    const st = document.createElement("td");
    const chip = document.createElement("span");
    chip.className = "vc-chip";
    if (c.status === "ok") chip.textContent = t.check.ok;
    else {
      chip.dataset.k = c.status === "bad" ? "inactive" : "many";
      chip.textContent = c.status === "bad" ? t.check.bad : t.check.warn;
    }
    st.appendChild(chip);
    tr.append(th, td, st);
    tb.appendChild(tr);
  }
  $("#checks-note").textContent = t.checksNote(ok, r.checks.length);
}

function findingBody(f) {
  const lines = findingItems(f, EN ? "en" : "ko");
  const max = 4;
  const shown = lines.slice(0, max);
  let rest = lines.length - shown.length;
  const which = EN ? " and " + rest + " more" : ` 외 ${rest}곳`;
  return shown.join("\n") + (rest > 0 ? which : "");
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => sevFilter === "all" || f.severity === sevFilter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "hint";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const li = document.createElement("li");
    li.className = "finding";
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.textContent = findingTitle(f.code, EN ? "en" : "ko");
    const where = document.createElement("span");
    where.className = "finding__line";
    where.textContent = `${t.names[f.signal]} · ${t.findNote(f.count)}`;
    head.append(h, where);
    const text = document.createElement("p");
    text.className = "finding__text";
    text.textContent = findingBody(f);
    body.append(head, text);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function foldersOf(rows) {
  const map = new Map();
  for (const r of rows) {
    const parts = r.path.split("/");
    const folder = parts.length > 1 ? parts[0] + "/" : (EN ? "root" : "루트");
    if (!map.has(folder)) map.set(folder, { folder, ok: 0, extra: 0, missing: 0, total: 0 });
    const m = map.get(folder);
    m[r.key] += 1;
    m.total += 1;
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.folder.localeCompare(b.folder, "en")).slice(0, 10);
}

function renderChart(r) {
  const box = $("#chart-body");
  box.innerHTML = "";
  const groups = foldersOf(r.rows);
  if (!groups.length) return;
  const W = 1000;
  const H = 220;
  const padL = 6;
  const padB = 30;
  const gap = 14;
  const n = groups.length;
  const bw = Math.min(72, (W - padL * 2 - gap * (n - 1)) / n);
  const max = Math.max(1, ...groups.map((g) => g.total));
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", EN ? "Files per folder, declared or not" : "폴더별 파일 수 — 선언·미선언·누락");
  const slot = (W - padL * 2) / n;
  groups.forEach((g, i) => {
    const x = padL + slot * i + (slot - bw) / 2;
    let y = H - padB;
    const parts = [
      ["ok", "vs-decl"],
      ["extra", "vs-extra"],
      ["missing", "vs-miss"],
    ];
    for (const [key, cls] of parts) {
      if (!g[key]) continue;
      const h = ((H - padB - 12) * g[key]) / max;
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("x", String(x));
      rect.setAttribute("y", String(y - h));
      rect.setAttribute("width", String(bw));
      rect.setAttribute("height", String(Math.max(1, h)));
      rect.setAttribute("rx", "2");
      rect.setAttribute("class", cls);
      svg.appendChild(rect);
      y -= h + 1;
    }
    const label = document.createElementNS(NS, "text");
    label.setAttribute("x", String(x + bw / 2));
    label.setAttribute("y", String(H - 10));
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("class", "vs-day");
    const name = g.folder.length > 12 ? g.folder.slice(0, 11) + "…" : g.folder;
    label.textContent = name;
    svg.appendChild(label);
    const num = document.createElementNS(NS, "text");
    num.setAttribute("x", String(x + bw / 2));
    num.setAttribute("y", String(y - 4));
    num.setAttribute("text-anchor", "middle");
    num.setAttribute("class", "vs-day");
    num.textContent = String(g.total);
    svg.appendChild(num);
  });
  box.appendChild(svg);
  $("#folders-note").textContent = t.foldersNote(groups.length);
  $("#k-declared").textContent = NF.format(r.stats.declared);
  $("#k-files").textContent = NF.format(r.stats.files);
  $("#k-missing").textContent = NF.format(r.stats.missing);
  $("#k-extra").textContent = NF.format(r.stats.extra);
}

function renderFiles(r) {
  const tb = $("#files-table tbody");
  tb.innerHTML = "";
  const list = r.rows.filter((x) => fileFilter === "all" || x.key === fileFilter);
  if (!list.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 4;
    td.textContent = t.tableEmpty;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const row of list) {
    const tr = document.createElement("tr");
    if (row.key === "missing") tr.className = "is-miss";
    if (row.key === "extra") tr.className = "is-extra";
    const p = document.createElement("th");
    p.scope = "row";
    p.className = "mono";
    p.textContent = row.path;
    const d = document.createElement("td");
    d.textContent = row.declared ? "Y" : "—";
    const e = document.createElement("td");
    e.textContent = row.exists ? "Y" : "—";
    const v = document.createElement("td");
    const chip = document.createElement("span");
    chip.className = "vc-chip";
    if (row.key === "ok") chip.textContent = t.verdict.ok;
    else {
      chip.dataset.k = row.key === "missing" ? "many" : "inactive";
      chip.textContent = t.verdict[row.key];
    }
    v.appendChild(chip);
    tr.append(p, d, e, v);
    tb.appendChild(tr);
  }
}

function lost(score, max) {
  return Math.round((max - score) * 10) / 10;
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = SIGNALS.map((s) => ({ s, lost: lost(r.signals[s.key].score, s.max) })).sort((a, b) => b.lost - a.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ s, lost: v }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = t.names[s.key];
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(v);
    const ev = document.createElement("p");
    ev.className = "fixcard__ev";
    ev.textContent = t.ev[s.key](r.signals[s.key]);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[s.key];
    card.append(num, h, lostEl, ev, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const li = document.createElement("li");
    const body = findingBody(f).split("\n").join(EN ? "; " : " · ");
    li.textContent = `${findingTitle(f.code, EN ? "en" : "ko")} (${t.names[f.signal]}) — ${body}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#manifest-text").value = "";
    $("#tree-text").value = "";
    state = null;
    renderEmpty();
    $("#manifest-text").focus();
  });
  $("#sample-defect").addEventListener("click", () => useSample("defect"));
  $("#sample-defect-2").addEventListener("click", () => useSample("defect"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#file-manifest").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      $("#manifest-text").value = await file.text();
      $("#input-status").textContent = t.manifestOk;
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $("#file-tree").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#tree-text").value = text;
      const n = text.split(/\r?\n/).filter((x) => x.trim()).length;
      $("#input-status").textContent = t.treeOk(n);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg[data-sev]").forEach((b) => {
    b.addEventListener("click", () => {
      sevFilter = b.dataset.sev;
      $$(".seg[data-sev]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $$(".seg[data-file]").forEach((b) => {
    b.addEventListener("click", () => {
      fileFilter = b.dataset.file;
      $$(".seg[data-file]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFiles(state);
    });
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Package check" : "패키지 제출 전 점검"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("packcheck-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("packcheck-files.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("defect");

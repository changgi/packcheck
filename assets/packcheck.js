/*!
 * packcheck.js — 패키지 제출 전 점검 엔진 (서버 없음, 표준 라이브러리만)
 *
 * 입력: manifest.json 본문 + 파일 목록(한 줄에 경로 하나).
 * 출력: 여덟 신호 점수·발견·선언/실재 대조표·요건표·조서 문장.
 *
 * 이 파일은 DOM 을 모른다(단위 테스트가 그대로 import 한다).
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";

export const SIGNALS = [
  { key: "declared", name: "선언한 파일이 없음", max: 12.5 },
  { key: "undeclared", name: "선언하지 않은 파일", max: 12.5 },
  { key: "meta", name: "제출 메타 요건", max: 12.5 },
  { key: "entry", name: "진입점과 형식", max: 12.5 },
  { key: "secrets", name: "비밀값·개인정보 흔적", max: 12.5 },
  { key: "names", name: "파일 이름 위생", max: 12.5 },
  { key: "weight", name: "무게·남은 파일", max: 12.5 },
  { key: "docs", name: "설명·사용 예·라이선스", max: 12.5 },
];

export const SEVERITY_POINTS = { high: 6, med: 2, low: 0.8 };

const ALLOW_EXTRA = new Set([".gitignore", ".gitattributes", "manifest.json", "package.json"]);

const SECRET_NAMES = [
  /(^|\/)\.env(\.[^/]*)?$/i,
  /(^|\/)id_rsa(\.pub)?$/i,
  /(^|\/)id_ed25519(\.pub)?$/i,
  /\.(key|pem|p12|pfx|keystore)$/i,
  /(^|\/)(credentials|secrets?|tokens?)\.(json|txt|ya?ml|env)$/i,
  /(^|\/)\.npmrc$/i,
  /(^|\/)\.netrc$/i,
  /(^|\/)service-account[^/]*\.json$/i,
];
const SECRET_TEXT = [
  [/sk-ant-[A-Za-z0-9_-]{16,}/, "Anthropic 키"],
  [/gh[pousr]_[A-Za-z0-9]{20,}/, "GitHub 토큰"],
  [/AKIA[0-9A-Z]{16}/, "AWS 키"],
  [/xox[baprs]-[A-Za-z0-9-]{10,}/, "Slack 토큰"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "개인키 본문"],
  [/\beyJhbGciOi[A-Za-z0-9_-]{16,}/, "JWT"],
  [/\b01[016789]-?\d{3,4}-?\d{4}\b/, "휴대전화번호"],
  [/\b\d{6}-[1-4]\d{6}\b/, "주민등록번호"],
];
const JUNK_DIR = /(^|\/)(node_modules|\.git|dist|build|__pycache__|\.venv|venv|\.idea|\.vscode)\//i;
const JUNK_FILE = /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/i;
const HEAVY_EXT = /\.(mp4|mov|avi|zip|7z|rar|psd|ai|fig|sketch|dmg|iso|tar|gz)$/i;
const ENTRY_EXT = /\.(md|markdown|json|js|mjs|cjs|ts|py|sh|bash|ya?ml|toml|txt)$/i;
const BAD_NAME_CHAR = /[[\](){}&;,'"`|<>*?]/;
const COPY_SUFFIX = /(^|[\s._-])(copy|final[-_]?final|복사본|최종본)([\s._-]|$)/i;

/* ── 입력 다듬기 ─────────────────────────────────────────────────────── */

export function parseManifest(text) {
  const raw = String(text || "").replace(/^\uFEFF/, "").trim();
  if (!raw) return { ok: false, error: "empty" };
  try {
    const m = JSON.parse(raw);
    if (!m || typeof m !== "object" || Array.isArray(m)) return { ok: false, error: "object" };
    return { ok: true, manifest: m };
  } catch (e) {
    return { ok: false, error: "json", message: String((e && e.message) || e).slice(0, 120) };
  }
}

export function parseTree(text) {
  const seen = new Set();
  const files = [];
  for (const line of String(text || "").split(/\r?\n/)) {
    let s = line.replace(/\t/g, "    ").trim();
    if (!s) continue;
    if (s.startsWith("#") || s.startsWith("//")) continue;
    s = s.replace(/^(?:[│|]\s*)*(?:[├└]──?\s*)?/, "").replace(/^\.\//, "");
    if (!s || s.endsWith("/")) continue;
    if (/^\d+ (files?|개|directories?)/i.test(s)) continue;
    const key = s.replace(/\\/g, "/");
    if (seen.has(key)) continue;
    seen.add(key);
    files.push(s);
  }
  return files;
}

const norm = (p) => String(p || "").trim().replace(/^\.\//, "").replace(/\\/g, "/");

function asList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x)).filter((x) => x.trim());
  if (typeof v === "string" && v.trim()) return v.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
  return [];
}

/* ── 발견 모으기(같은 신호·같은 코드는 한 건으로 묶는다) ─────────────── */

function add(findings, signal, code, severity, data = {}, paths = []) {
  let f = findings.find((x) => x.signal === signal && x.code === code);
  if (!f) {
    f = { signal, code, severity, items: [], count: 0 };
    findings.push(f);
  }
  f.items.push({ severity, data, paths });
  f.count += 1;
  if (SEVERITY_POINTS[severity] > SEVERITY_POINTS[f.severity]) f.severity = severity;
  return f;
}

function signalScore(findings, signal, max) {
  let lost = 0;
  let count = 0;
  for (const f of findings) {
    if (f.signal !== signal) continue;
    for (const it of f.items) lost += SEVERITY_POINTS[it.severity];
    count += f.count;
  }
  lost = Math.min(max, Math.round(lost * 10) / 10);
  return { lost, count, score: Math.round((max - lost) * 10) / 10 };
}

/* ── 판정 ────────────────────────────────────────────────────────────── */

export function analyze(manifestText, treeText) {
  const mu = parseManifest(manifestText);
  if (!mu.ok) return { ok: false, error: mu.error, message: mu.message };
  const m = mu.manifest;
  const files = parseTree(treeText);
  if (!files.length) return { ok: false, error: "tree" };

  const fileSet = new Set(files.map(norm));
  const lowerMap = new Map();
  for (const f of files) {
    const k = norm(f).toLowerCase();
    if (!lowerMap.has(k)) lowerMap.set(k, []);
    lowerMap.get(k).push(norm(f));
  }

  const declared = asList(m.files).map(norm);
  const declaredSet = new Set(declared);
  const findings = [];
  const entry = norm(m.entry || "");

  /* 1. 선언한 파일이 실재하는가 */
  if (!declared.length) add(findings, "declared", "noFiles", "high", {});
  for (const d of declared) {
    if (fileSet.has(d)) continue;
    const sev = entry && d === entry ? "high" : "med";
    add(findings, "declared", "missing", sev, { path: d, hint: lowerMap.has(d.toLowerCase()) ? d.toLowerCase() : "" }, [d]);
  }

  /* 2. 선언하지 않은 파일 (비밀값 이름은 ⑤에서 센다) */
  for (const f of files) {
    const n = norm(f);
    if (declaredSet.has(n)) continue;
    const base = n.split("/").pop();
    if (ALLOW_EXTRA.has(n) || ALLOW_EXTRA.has(base)) continue;
    if (SECRET_NAMES.some((re) => re.test(n))) continue;
    add(findings, "undeclared", "extraFile", "med", { path: n }, [n]);
  }

  /* 3. 제출 메타 요건 */
  const name = String(m.name || "").trim();
  if (!name) add(findings, "meta", "nameMissing", "high", {});
  else {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) add(findings, "meta", "namePattern", "med", { value: name }, []);
    if (name.length < 2 || name.length > 64) add(findings, "meta", "nameLength", "med", { value: name, len: name.length }, []);
  }
  const version = String(m.version || "").trim();
  if (!version) add(findings, "meta", "versionMissing", "high", {});
  else if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) add(findings, "meta", "versionFormat", "med", { value: version }, []);

  const desc = String(m.description || "").trim();
  if (!desc) add(findings, "meta", "descMissing", "high", {});
  else if (desc.length < 30 || desc.length > 200) add(findings, "meta", "descLength", "med", { len: desc.length }, []);

  const tags = asList(m.tags);
  if (!tags.length) add(findings, "meta", "tagsMissing", "med", {});
  else {
    if (tags.length < 3 || tags.length > 10) add(findings, "meta", "tagsCount", "low", { count: tags.length }, []);
    const lower = tags.map((t) => t.toLowerCase());
    const dup = [...new Set(lower.filter((t, i) => lower.indexOf(t) !== i))];
    if (dup.length) add(findings, "meta", "tagsDup", "low", { dup }, []);
    if (tags.some((t) => t !== t.toLowerCase())) add(findings, "meta", "tagsCase", "low", {}, []);
  }
  if (!String(m.author || "").trim()) add(findings, "meta", "authorMissing", "low", {});
  if (!String(m.created || "").trim()) add(findings, "meta", "createdMissing", "low", {});

  const licenseField = String(m.license || "").trim();
  const hasLicenseFile = files.some((f) => /(^|\/)LICEN[CS]E(\.(md|txt))?$/i.test(norm(f)));
  if (!licenseField && !hasLicenseFile) add(findings, "meta", "licenseMissing", "med", {});
  if (declared.length > 40) add(findings, "meta", "filesMany", "med", { count: declared.length }, []);

  /* 4. 진입점과 형식 */
  if (!entry) add(findings, "entry", "entryMissing", "high", {});
  else {
    if (declared.length && !declaredSet.has(entry)) add(findings, "entry", "entryUndeclared", "med", { value: entry }, []);
    if (!ENTRY_EXT.test(entry)) add(findings, "entry", "entryExt", "med", { value: entry }, []);
    if (entry.split("/").length > 3) add(findings, "entry", "entryDeep", "low", { value: entry, depth: entry.split("/").length }, []);
  }

  /* 5. 비밀값·개인정보 흔적 */
  const rawManifest = String(manifestText || "");
  for (const [re, label] of SECRET_TEXT) {
    if (re.test(rawManifest)) add(findings, "secrets", "secretText", "high", { label }, []);
  }
  for (const f of files) {
    const n = norm(f);
    if (SECRET_NAMES.some((re) => re.test(n))) add(findings, "secrets", "secretFile", "high", { path: n }, [n]);
  }

  /* 6. 파일 이름 위생 */
  for (const f of files) {
    const n = norm(f);
    const base = n.split("/").pop();
    if (/[^\x20-\x7E]/.test(n)) add(findings, "names", "nonAscii", "low", { path: n }, [n]);
    if (/\s/.test(base)) add(findings, "names", "space", "med", { path: n }, [n]);
    if (/\\/.test(f)) add(findings, "names", "backslash", "med", { path: f }, [n]);
    if (n.length > 100) add(findings, "names", "longPath", "low", { path: n, len: n.length }, [n]);
    if (BAD_NAME_CHAR.test(base)) add(findings, "names", "badChar", "low", { path: n }, [n]);
    if (/^\s|\s$/.test(base) || /\s{2,}/.test(base)) add(findings, "names", "padSpace", "low", { path: n }, [n]);
  }
  for (const [, group] of lowerMap) {
    if (group.length > 1) add(findings, "names", "caseDuplicate", "high", { paths: group }, group);
  }

  /* 7. 무게·남은 파일 */
  for (const f of files) {
    const n = norm(f);
    if (JUNK_DIR.test(n)) add(findings, "weight", "junkDir", "high", { path: n }, [n]);
    else if (JUNK_FILE.test(n)) add(findings, "weight", "junkFile", "med", { path: n }, [n]);
    else if (HEAVY_EXT.test(n)) add(findings, "weight", "heavy", "med", { path: n }, [n]);
    else if (COPY_SUFFIX.test(n)) add(findings, "weight", "copyName", "low", { path: n }, [n]);
  }
  if (files.length > 60) add(findings, "weight", "manyFiles", "med", { count: files.length }, []);

  /* 8. 설명·사용 예·라이선스 */
  const readme = files.find((f) => /(^|\/)README(\.(md|txt))?$/i.test(norm(f)));
  if (!readme) add(findings, "docs", "readmeMissing", "high", {});
  else if (!declaredSet.has(norm(readme))) add(findings, "docs", "readmeUndeclared", "med", { path: norm(readme) }, [norm(readme)]);
  const hasExamples = files.some((f) => /(^|\/)(examples?|samples?|demos?)\//i.test(norm(f)));
  if (!hasExamples) add(findings, "docs", "examplesMissing", "low", {});
  if (!files.some((f) => /(^|\/)(CHANGELOG|CHANGES)(\.(md|txt))?$/i.test(norm(f)))) add(findings, "docs", "changelogMissing", "low", {});

  /* 점수 */
  const signals = {};
  let lost = 0;
  for (const s of SIGNALS) {
    const r = signalScore(findings, s.key, s.max);
    signals[s.key] = r;
    lost += r.lost;
  }
  let score = Math.max(0, Math.round((100 - lost) * 10) / 10);
  const stats = {
    declared: declared.length,
    files: files.length,
    missing: 0,
    extra: 0,
    name: name || "—",
    version: version || "—",
    findings: findings.reduce((n, f) => n + f.count, 0),
  };

  /* 선언/실재 대조 행 */
  const rows = [];
  const all = [...new Set([...declared, ...files.map(norm)])].sort((a, b) => a.localeCompare(b, "en"));
  for (const p of all) {
    const isDecl = declaredSet.has(p);
    const exists = fileSet.has(p);
    const key = !isDecl && exists ? "extra" : isDecl && !exists ? "missing" : "ok";
    if (key === "missing") stats.missing += 1;
    if (key === "extra") stats.extra += 1;
    rows.push({ path: p, declared: isDecl, exists, key });
  }

  /* 요건표 */
  const checks = [
    { key: "name", label: "이름", value: name || "—", status: !name ? "bad" : /^[a-z0-9][a-z0-9-]*$/.test(name) && name.length <= 64 ? "ok" : "warn" },
    { key: "version", label: "버전", value: version || "—", status: !version ? "bad" : /^\d+\.\d+\.\d+/.test(version) ? "ok" : "warn" },
    { key: "description", label: "설명", value: desc ? `${desc.length}자` : "—", status: !desc ? "bad" : desc.length >= 30 && desc.length <= 200 ? "ok" : "warn" },
    { key: "tags", label: "태그", value: tags.length ? `${tags.length}개` : "—", status: tags.length >= 3 && tags.length <= 10 ? "ok" : "warn" },
    { key: "entry", label: "진입점", value: entry || "—", status: !entry ? "bad" : fileSet.has(entry) ? "ok" : "bad" },
    { key: "files", label: "선언 파일", value: `${declared.length}개`, status: declared.length >= 3 ? "ok" : "warn" },
    { key: "readme", label: "README", value: readme ? norm(readme) : "—", status: readme ? "ok" : "bad" },
    { key: "license", label: "라이선스", value: licenseField || (hasLicenseFile ? "LICENSE 파일" : "—"), status: licenseField || hasLicenseFile ? "ok" : "bad" },
    { key: "examples", label: "사용 예", value: hasExamples ? "있음" : "—", status: hasExamples ? "ok" : "warn" },
  ];

  if (stats.files > 0 && stats.files < 3) score = Math.min(score, 40);

  return {
    ok: true,
    score,
    grade: score >= 97 ? "A+" : score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F",
    band: score >= 97 ? "ready" : score >= 80 ? "partial" : "poor",
    signals,
    findings,
    rows,
    checks,
    stats,
    entry,
    tags,
    description: desc,
    ruleDate: RULE_DATE,
    version: VERSION,
  };
}

/* ── 문구·내보내기 ──────────────────────────────────────────────────── */

const TITLE = {
  missing: { ko: "선언한 파일이 없음", en: "Declared file missing" },
  noFiles: { ko: "files 목록이 비어 있음", en: "Empty files list" },
  extraFile: { ko: "선언하지 않은 파일", en: "Undeclared file" },
  nameMissing: { ko: "이름 없음", en: "Name missing" },
  namePattern: { ko: "이름 형식", en: "Name format" },
  nameLength: { ko: "이름 길이", en: "Name length" },
  versionMissing: { ko: "버전 없음", en: "Version missing" },
  versionFormat: { ko: "버전 형식", en: "Version format" },
  descMissing: { ko: "설명 없음", en: "Description missing" },
  descLength: { ko: "설명 길이", en: "Description length" },
  tagsMissing: { ko: "태그 없음", en: "Tags missing" },
  tagsCount: { ko: "태그 개수", en: "Tag count" },
  tagsDup: { ko: "태그 중복", en: "Duplicate tags" },
  tagsCase: { ko: "태그 대소문자", en: "Tag case" },
  authorMissing: { ko: "작성자 없음", en: "Author missing" },
  createdMissing: { ko: "작성일 없음", en: "Created date missing" },
  licenseMissing: { ko: "라이선스 없음", en: "License missing" },
  filesMany: { ko: "선언 파일 과다", en: "Too many declared files" },
  entryMissing: { ko: "진입점 없음", en: "Entry missing" },
  entryUndeclared: { ko: "진입점이 files 에 없음", en: "Entry not in files" },
  entryExt: { ko: "진입점 확장자", en: "Entry extension" },
  entryDeep: { ko: "진입점 깊이", en: "Entry depth" },
  secretText: { ko: "본문에 비밀값 모양", en: "Secret-shaped text" },
  secretFile: { ko: "비밀값으로 보이는 파일", en: "Probable secret file" },
  nonAscii: { ko: "한글·비ASCII 이름", en: "Non-ASCII name" },
  space: { ko: "이름에 공백", en: "Space in name" },
  backslash: { ko: "역슬래시 구분자", en: "Backslash separator" },
  longPath: { ko: "경로 100자 초과", en: "Path over 100 chars" },
  badChar: { ko: "특수문자 이름", en: "Special characters" },
  padSpace: { ko: "앞뒤·연속 공백", en: "Padded spaces" },
  caseDuplicate: { ko: "대소문자만 다른 경로", en: "Case-only duplicate" },
  junkDir: { ko: "빌드·의존성 폴더", en: "Build or dependency folder" },
  junkFile: { ko: "OS 찌꺼기 파일", en: "OS junk file" },
  heavy: { ko: "무거운 파일", en: "Heavy file" },
  copyName: { ko: "복사본 이름", en: "Copy-style name" },
  manyFiles: { ko: "파일 수 과다", en: "Too many files" },
  readmeMissing: { ko: "README 없음", en: "README missing" },
  readmeUndeclared: { ko: "README 미선언", en: "README undeclared" },
  examplesMissing: { ko: "사용 예 없음", en: "No examples" },
  changelogMissing: { ko: "CHANGELOG 없음", en: "No CHANGELOG" },
};

export function findingTitle(code, lang = "ko") {
  const t = TITLE[code];
  return t ? t[lang] || t.ko : code;
}

export function findingItems(f, lang = "ko") {
  const lines = [];
  for (const it of f.items) {
    const d = it.data || {};
    if (d.paths && d.paths.length) lines.push(d.paths.join("  ·  "));
    else if (d.path) lines.push(d.path + (d.hint ? (lang === "en" ? `  (case differs: ${d.hint})` : `  (대소문자 다름: ${d.hint})`) : ""));
    else if (d.label) lines.push(d.label);
    else if (d.dup) lines.push(d.dup.join(", "));
    else if (d.value) lines.push(`${d.value}${d.len ? ` — ${d.len}` : ""}`);
    else if (d.count != null) lines.push(`${d.count}`);
    else lines.push("");
  }
  return lines.filter((s, i) => s || i === 0);
}

const esc = (v) => {
  const s = String(v == null ? "" : v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(res, lang = "ko") {
  const head = lang === "en" ? ["path", "declared", "exists", "verdict"] : ["경로", "선언", "실재", "판정"];
  const verdict = lang === "en"
    ? { ok: "declared + present", missing: "declared, missing", extra: "present, undeclared" }
    : { ok: "선언·실재", missing: "선언했지만 없음", extra: "실재하지만 미선언" };
  const lines = [head.join(",")];
  for (const r of res.rows) lines.push([esc(r.path), r.declared ? "Y" : "N", r.exists ? "Y" : "N", esc(verdict[r.key])].join(","));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

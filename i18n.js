/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 패키지": "01 — Package",
"02 — 점수": "02 — Score",
"03 — 발견": "03 — Findings",
"04 — 대조": "04 — Compare",
"05 — 할 일": "05 — To fix",
"06 — 보고서": "06 — Report",
"07 — 규칙": "07 — Rules",
"CSV 저장": "Save CSV",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"Packcheck 홈": "Packcheck home",
"manifest 에 적은 파일과 실제 파일을 맞대어, 내보내기 전에 고칠 자리를 남기는 정적 페이지입니다. 패키지를 고치거나 어디로 보내지 않습니다.": "A static page that lines a manifest up against the files present and leaves the places to fix before shipping. It does not change the package or send it anywhere.",
"manifest 에서는 name·version·files·entry 를 먼저 읽습니다. 파일 목록은 SKILL.md 처럼 경로만 있어도 되고, tree 출력의 가지 기호와 ./ 는 걷어냅니다. 붙여넣은 내용은 전송·저장되지 않습니다.": "The manifest is read for name, version, files and entry first. The file list only needs paths like SKILL.md; tree glyphs and ./ are stripped. What you paste is never sent or stored.",
"manifest 의 값과 파일 경로만 읽습니다. 파일을 열어 내용을 보지 않으므로, 비밀값은 이름(.env·id_rsa·키 확장자)과 manifest 본문에 남은 키 모양으로만 찾습니다. 코드 품질·보안 취약점·실제 동작은 판정하지 않습니다.": "It reads manifest values and file paths only. Because files are never opened, secrets are found by name (.env, id_rsa, key extensions) and by key-shaped strings left in the manifest body. Code quality, vulnerabilities and runtime behaviour are not judged.",
"manifest.json 에 적은 파일과 실제 폴더에 든 파일을 맞대어 놓습니다. 적었는데 없는 파일, 넣었는데 적지 않은 파일, 이름에 남은 공백과 한글, 비밀값처럼 보이는 파일, 제출 요건에서 빠진 항목을 세고 고칠 순서를 남깁니다. 패키지를 어디로도 보내지 않습니다.": "Line up the files a manifest.json declares against the files the folder actually holds. It counts what you listed but is missing, what you packed but never listed, spaces and Korean left in file names, files that look like secrets, and requirements left blank — then leaves the order to fix them. The package goes nowhere.",
"manifest.json 열기": "Open manifest.json",
"© 2026 송창기 · MIT License · 파일 전송 없음(no server)": "© 2026 Song Chang-gi · MIT License · no file ever sent (no server)",
"값": "Value",
"같은 규칙에 걸린 파일은 한 건으로 묶고, 걸린 경로를 함께 적습니다. 심각도는 높음·보통·낮음 셋이며, 점수는 걸린 항목마다 깎입니다.": "Files caught by the same rule are grouped into one entry with their paths. Severity has three steps — high, medium, low — and the score drops for every item caught.",
"경로": "Path",
"규칙": "Rules",
"기준은 이 도구의 것": "The thresholds are this tool's own",
"남은 확인 목록": "Remaining checklist",
"낮음": "Low",
"내 패키지 넣기": "Check my package",
"내보내기 전에 세 가지": "Three things before you ship",
"높음": "High",
"누락": "Missing",
"대조": "Compare",
"대조 필터": "Comparison filter",
"두 가지를 그대로 붙여넣으세요": "Paste both sides as they are",
"만든 사람": "Made by",
"맞음": "Matched",
"무게": "Weight",
"무엇을 먼저 볼까": "What to look at first",
"무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(파일 수·선언 수·판정 규칙)을 함께 적습니다. 이 보고서는 패키지의 품질을 판정하지 않고, 내보내기 전에 확인할 자리만 남깁니다.": "Every sentence carries the conditions behind its number — file count, declared count, rule date. This report does not judge the quality of the package; it only leaves the places to check before shipping.",
"미선언": "Undeclared",
"미선언 파일": "Undeclared files",
"바닥글 링크": "Footer links",
"바로 점검하기": "Check the sample",
"발견": "Findings",
"발견 22곳": "22 to fix",
"발견한 것": "What was found",
"버전": "Version",
"버전 v1.0.0 · 외부 CDN 0 · 정적 페이지": "version v1.0.0 · zero external CDNs · static page",
"보고서": "Report",
"보통": "Medium",
"붙여넣은 manifest 와 파일 목록은 브라우저 안에서만 읽고, 점검이 끝나면 아무것도 저장하지 않습니다. 내려받는 CSV·Markdown 은 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 패키지입니다.": "The pasted manifest and file list are read inside the browser only, and nothing is stored when the check ends. The CSV and Markdown are produced only when you save them yourself. Every sample is a fictional package.",
"비밀": "Secrets",
"비밀값으로 보이는 파일": "Secret-looking files",
"비우기": "Clear",
"사용 안내": "How to use",
"선언": "Declared",
"선언 파일": "Declared files",
"선언·실재": "Declared + present",
"선언과 실제를 한 줄씩": "Declaration and reality, line by line",
"선언했지만 없음": "Declared but absent",
"설명": "Docs",
"설치": "installs",
"숫자에 조건을 붙여": "Numbers with their conditions",
"신호": "signals",
"실재": "Present",
"실재하지만 미선언": "Present but undeclared",
"실제 파일": "Files present",
"실제로 든 파일": "and what is in the folder",
"심각도 필터": "Severity filter",
"어긋난 곳만 모아": "Only what is out of line",
"없는 파일": "Missing files",
"없음": "Missing",
"여덟 신호": "Eight signals",
"왼쪽에는 manifest.json 본문, 오른쪽에는 파일 목록을 넣습니다. 파일 목록은 터미널에서 find . -type f 또는 git ls-files 를 실행해 나온 결과를 그대로 붙여넣으면 됩니다. 읽는 것은 이름뿐이고, 파일 내용은 열지 않습니다.": "The left field takes the body of manifest.json, the right one the file list. For the list, run find . -type f or git ls-files in a terminal and paste the output as it is. Only names are read; file contents are never opened.",
"요건": "Meta",
"위 칸은 폴더별로 센 파일 수입니다. 짙은 남색이 선언한 파일, 주홍이 넣었지만 적지 않은 파일, 황갈색이 적었지만 없는 파일입니다.": "The bars count files by folder. Deep navy is declared and present, vermilion is present but undeclared, ochre is declared but absent.",
"이 도구는 브라우저에서 파일 목록을 셉니다. JavaScript를 켜 주세요.": "This tool counts the file list in your browser. Please turn JavaScript on.",
"이름": "Name",
"이름 2~64자·설명 30~200자·태그 3~10개·경로 100자 같은 값은 스토어마다 다릅니다. 여기 값은 흔한 제출 양식을 기준으로 이 도구가 정한 실무 기준이며, 기관·플랫폼의 규정을 대신하지 않습니다.": "Values such as a 2–64 character name, a 30–200 character description, 3–10 tags or a 100 character path differ from store to store. The numbers here are working thresholds this tool chose from common submission forms; they do not replace an institution's or platform's rules.",
"이름만 읽는다": "Only names are read",
"인쇄 · PDF": "Print · PDF",
"적어 둔 파일과": "What you listed",
"적힌 값": "Value found",
"전송": "sent",
"전체": "All",
"점 만점": "points",
"점검 점수": "Check score",
"점검하기": "Check it",
"점수": "Score",
"점수는 여덟 신호의 합입니다. 점수와 별도로, 이 도구가 보지 못한 것(파일 내용, 라이선스 전문, 실제 동작)을 항상 함께 적습니다.": "The score sums eight signals. Apart from the score, it always states what this tool could not see: file contents, the full licence text, and how the thing actually runs.",
"점수를 가장 많이 잃은 신호부터 정합니다. 확인이 끝나면 그 자리에 무엇을 적을지 함께 남깁니다.": "It starts with the signal that lost the most points, and leaves what to write in that place once the check is done.",
"제출 요건": "Submission requirements",
"주요 섹션": "Main sections",
"진입점": "Entry",
"태그": "Tags",
"파일": "Files",
"파일 14 · 선언 8": "14 files · 8 declared",
"파일 목록 — 한 줄에 경로 하나": "File list — one path per line",
"파일 목록 열기": "Open a file list",
"파일 한 줄씩": "File by file",
"파일이 3개보다 적으면 점수를 40 이하로 제한합니다. 대소문자만 다른 경로는 윈도우에서 한 파일이 되므로 높음으로 셉니다. 한글·공백 이름은 도구·터미널에 따라 깨지므로 낮음·보통으로 나눠 셉니다.": "With fewer than three files the score is capped at 40. Paths that differ only in letter case are counted as high, because on Windows they become one file. Korean and spaces in names break differently from tool to tool, so they are split between low and medium.",
"판정": "Verdict",
"판정 규칙": "Rules",
"패키지": "Package",
"패키지 넣기로 바로 가기": "Skip to the package fields",
"패키지 두 쪽": "Both sides of the package",
"패키지 제출 전 점검": "Pre-submission package check",
"패키지는 남지 않는다": "The package is not kept",
"폴더별 대조": "By folder",
"표본 · travel-plan-mvp-builder 1.2": "Sample · travel-plan-mvp-builder 1.2",
"표본 — 손볼 곳이 많은 패키지": "Sample — a package with work to do",
"표본 — 정리된 패키지": "Sample — a tidy package",
"표본 패키지 점검 요약": "Sample package check summary",
"할 일": "To fix",
"항목": "Item"
};
  var RULES = [];
  var TITLE_EN = "Packcheck — what you listed and what is in the folder";
  var META_EN = {"description": "Paste a manifest.json and a file list: Packcheck counts declared-but-missing files, undeclared files, secret-looking names, file-name hygiene and submission requirements, then puts the fixes in order. Nothing leaves the browser.", "og:title": "What you listed and what is in the folder", "og:description": "Compare a manifest with the actual file list: missing declarations, undeclared files, secrets, name hygiene, submission requirements — and the order to fix them.", "og:image:alt": "Packcheck screen — a manifest-to-files comparison table and a check score", "twitter:title": "Packcheck — what you listed and what is in the folder", "twitter:description": "Before you ship a package, check that the declaration and the folder agree. Inside the browser only."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

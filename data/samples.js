/*!
 * samples.js — 내장 표본 두 벌(한국어판·영문판).
 * 표본의 인물·기관·패키지는 모두 가상입니다. 실제 자격증명은 들어 있지 않습니다.
 */

const DEFECT_KO_MANIFEST = `{
  "name": "Travel_Plan MVP Builder",
  "version": "1.2",
  "description": "여행 계획 앱을 만드는 스킬",
  "tags": ["mvp", "travel", "travel"],
  "entry": "SKILL.md",
  "files": [
    "SKILL.md",
    "references/planning-guide.md",
    "references/architecture.md",
    "references/build-guide.md",
    "references/mvp-checklist.md",
    "assets/templates/prd-template.md",
    "scripts/check_mvp.py",
    "assets/배포 가이드.pdf"
  ],
  "author": "김하늘",
  "created": "2026-08-31"
}`;

const DEFECT_KO_TREE = `SKILL.md
README.md
references/planning-guide.md
references/architecture.md
references/build-guide.md
assets/templates/prd-template.md
assets/templates/task-breakdown-template.md
assets/배포 가이드.pdf
scripts/check_mvp.py
.env.local
docs/작성 메모.md
docs/Draft.md
docs/draft.md
node_modules/vitest/dist/index.js`;

const CLEAN_KO_MANIFEST = `{
  "name": "palette-kit",
  "version": "1.0.0",
  "description": "공공기관 보고서에 쓰는 색·활자·표 양식을 한 벌로 묶어, 화면과 인쇄가 같은 모양으로 나오게 하는 스킬입니다.",
  "tags": ["design", "print", "report", "tokens", "korean"],
  "entry": "SKILL.md",
  "files": [
    "SKILL.md",
    "README.md",
    "LICENSE",
    "CHANGELOG.md",
    "references/usage.md",
    "examples/basic.md",
    "scripts/check_tokens.py"
  ],
  "author": "가상 스킬랩",
  "created": "2026-10-02",
  "license": "MIT"
}`;

const CLEAN_KO_TREE = `SKILL.md
README.md
LICENSE
CHANGELOG.md
references/usage.md
examples/basic.md
scripts/check_tokens.py`;

const DEFECT_EN_MANIFEST = `{
  "name": "Travel_Plan MVP Builder",
  "version": "1.2",
  "description": "Travel plan skill",
  "tags": ["mvp", "travel", "travel"],
  "entry": "SKILL.md",
  "files": [
    "SKILL.md",
    "references/planning-guide.md",
    "references/architecture.md",
    "references/build-guide.md",
    "references/mvp-checklist.md",
    "assets/templates/prd-template.md",
    "scripts/check_mvp.py",
    "assets/deploy guide.pdf"
  ],
  "author": "Haneul Kim",
  "created": "2026-08-31"
}`;

const DEFECT_EN_TREE = `SKILL.md
README.md
references/planning-guide.md
references/architecture.md
references/build-guide.md
assets/templates/prd-template.md
assets/templates/task-breakdown-template.md
assets/deploy guide.pdf
scripts/check_mvp.py
.env.local
docs/writing notes.md
docs/Draft.md
docs/draft.md
node_modules/vitest/dist/index.js`;

const CLEAN_EN_MANIFEST = `{
  "name": "palette-kit",
  "version": "1.0.0",
  "description": "One set of colours, type and table styles for public-sector reports, so the screen and the printed page come out the same shape.",
  "tags": ["design", "print", "report", "tokens", "korean"],
  "entry": "SKILL.md",
  "files": [
    "SKILL.md",
    "README.md",
    "LICENSE",
    "CHANGELOG.md",
    "references/usage.md",
    "examples/basic.md",
    "scripts/check_tokens.py"
  ],
  "author": "Sample Skill Lab",
  "created": "2026-10-02",
  "license": "MIT"
}`;

const CLEAN_EN_TREE = CLEAN_KO_TREE;

export const SAMPLE_DEFECT_KO = { manifest: DEFECT_KO_MANIFEST, tree: DEFECT_KO_TREE };
export const SAMPLE_CLEAN_KO = { manifest: CLEAN_KO_MANIFEST, tree: CLEAN_KO_TREE };
export const SAMPLE_DEFECT_EN = { manifest: DEFECT_EN_MANIFEST, tree: DEFECT_EN_TREE };
export const SAMPLE_CLEAN_EN = { manifest: CLEAN_EN_MANIFEST, tree: CLEAN_EN_TREE };

export function sample(kind, lang = "ko") {
  const ko = lang !== "en";
  if (kind === "clean") return ko ? SAMPLE_CLEAN_KO : SAMPLE_CLEAN_EN;
  return ko ? SAMPLE_DEFECT_KO : SAMPLE_DEFECT_EN;
}

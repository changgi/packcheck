import { describe, it, expect } from "vitest";
import { analyze, parseManifest, parseTree, SIGNALS, findingTitle, toCsv } from "../assets/packcheck.js";
import { SAMPLE_DEFECT_KO, SAMPLE_CLEAN_KO, SAMPLE_DEFECT_EN, SAMPLE_CLEAN_EN } from "../data/samples.js";

const run = (s) => analyze(s.manifest, s.tree);

describe("parseManifest", () => {
  it("빈 입력은 empty", () => {
    expect(parseManifest("").error).toBe("empty");
  });
  it("깨진 JSON 은 json 오류와 메시지를 남긴다", () => {
    const r = parseManifest('{"name": "x",}');
    expect(r.ok).toBe(false);
    expect(r.error).toBe("json");
    expect(typeof r.message).toBe("string");
  });
  it("배열은 object 오류", () => {
    expect(parseManifest("[1,2]").error).toBe("object");
  });
  it("BOM 을 벗긴다", () => {
    expect(parseManifest('\uFEFF{"name":"a-b"}').ok).toBe(true);
  });
});

describe("parseTree", () => {
  it("tree 기호·./ 접두사·빈 줄·주석을 걷어낸다", () => {
    const got = parseTree("./a.md\n├── b/c.md\n│   └── d.md\n\n# comment\nfolder/\n");
    expect(got).toEqual(["a.md", "b/c.md", "d.md"]);
  });
  it("같은 경로는 한 번만", () => {
    expect(parseTree("a.md\na.md\n")).toEqual(["a.md"]);
  });
});

describe("결함 표본 (한국어)", () => {
  const r = run(SAMPLE_DEFECT_KO);

  it("판정이 열린다", () => {
    expect(r.ok).toBe(true);
    expect(r.stats.declared).toBe(8);
    expect(r.stats.files).toBe(14);
  });

  it("점수·등급이 계산된다", () => {
    expect(r.score).toBeCloseTo(50, 1);
    expect(r.grade).toBe("F");
    expect(r.band).toBe("poor");
  });

  it("여덟 신호가 모두 있다", () => {
    for (const s of SIGNALS) {
      expect(r.signals[s.key]).toBeTruthy();
      expect(r.signals[s.key].score).toBeGreaterThanOrEqual(0);
      expect(r.signals[s.key].score).toBeLessThanOrEqual(s.max);
    }
  });

  it("선언했지만 없는 파일을 짚는다", () => {
    const f = r.findings.find((x) => x.code === "missing");
    expect(f.items[0].data.path).toBe("references/mvp-checklist.md");
    expect(f.severity).toBe("med");
  });

  it("선언하지 않은 파일 6건을 센다", () => {
    const f = r.findings.find((x) => x.code === "extraFile");
    expect(f.count).toBe(6);
    expect(f.items.map((i) => i.data.path)).toContain("docs/draft.md");
  });

  it("비밀값 이름(.env.local)을 ⑤에서 센다", () => {
    const f = r.findings.find((x) => x.code === "secretFile");
    expect(f.count).toBe(1);
    expect(f.items[0].data.path).toBe(".env.local");
    expect(r.signals.secrets.count).toBe(1);
  });

  it("대소문자만 다른 경로( Draft.md / draft.md )를 잡는다", () => {
    const f = r.findings.find((x) => x.code === "caseDuplicate");
    expect(f.items[0].data.paths.sort()).toEqual(["docs/Draft.md", "docs/draft.md"]);
  });

  it("node_modules 를 무게 신호에서 잡는다", () => {
    const f = r.findings.find((x) => x.code === "junkDir");
    expect(f.items[0].data.path).toContain("node_modules/");
  });

  it("메타 요건 넷을 짚는다", () => {
    const codes = r.findings.filter((x) => x.signal === "meta").map((x) => x.code);
    expect(codes).toEqual(expect.arrayContaining(["namePattern", "versionFormat", "descLength", "tagsDup", "licenseMissing"]));
  });

  it("대조표는 누락·미선언 행을 구분한다", () => {
    expect(r.rows.find((x) => x.path === "references/mvp-checklist.md").key).toBe("missing");
    expect(r.rows.find((x) => x.path === ".env.local").key).toBe("extra");
    expect(r.rows.find((x) => x.path === "SKILL.md").key).toBe("ok");
    expect(r.stats.missing).toBe(1);
    expect(r.stats.extra).toBe(7);
  });

  it("요건표 9행이 있고 진입점은 통과", () => {
    expect(r.checks.length).toBe(9);
    expect(r.checks.find((c) => c.key === "entry").status).toBe("ok");
    expect(r.checks.find((c) => c.key === "readme").status).toBe("ok");
    expect(r.checks.find((c) => c.key === "license").status).toBe("bad");
  });

  it("CSV 머리글과 행 수", () => {
    const csv = toCsv(r, "ko");
    const lines = csv.trim().split(/\r?\n/);
    expect(lines[0]).toContain("경로");
    expect(lines.length).toBe(r.rows.length + 1);
  });
});

describe("정리된 표본", () => {
  it("한국어 100.0 A+, 발견 0", () => {
    const r = run(SAMPLE_CLEAN_KO);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A+");
    expect(r.band).toBe("ready");
    expect(r.findings.length).toBe(0);
    expect(r.stats.missing).toBe(0);
    expect(r.stats.extra).toBe(0);
  });
  it("영문 100.0 A+", () => {
    const r = run(SAMPLE_CLEAN_EN);
    expect(r.score).toBe(100);
    expect(r.findings.length).toBe(0);
  });
});

describe("영문 결함 표본", () => {
  const r = run(SAMPLE_DEFECT_EN);
  it("같은 축에서 같은 수준으로 떨어진다", () => {
    expect(r.score).toBeCloseTo(51.6, 1);
    expect(r.grade).toBe("F");
    const codes = r.findings.map((f) => f.code);
    expect(codes).toContain("missing");
    expect(codes).toContain("extraFile");
    expect(codes).toContain("secretFile");
    expect(codes).toContain("caseDuplicate");
  });
});

describe("경계", () => {
  it("파일이 2개 이하면 40 이하로 제한", () => {
    const r = analyze('{"name":"a-b","version":"1.0.0","files":["a.md","b.md"],"entry":"a.md"}', "a.md\nb.md");
    expect(r.score).toBeLessThanOrEqual(40);
  });
  it("빈 파일 목록은 tree 오류", () => {
    expect(analyze('{"name":"a"}', "   ").error).toBe("tree");
  });
  it("신호 합은 100 에서 감점을 뺀 값과 같다", () => {
    const r = run(SAMPLE_DEFECT_KO);
    const sum = SIGNALS.reduce((n, s) => n + r.signals[s.key].score, 0);
    expect(Math.abs(sum - r.score)).toBeLessThan(0.05);
  });
  it("제목은 두 언어로 나온다", () => {
    expect(findingTitle("missing", "en")).toBe("Declared file missing");
    expect(findingTitle("missing", "ko")).toBe("선언한 파일이 없음");
  });
  it("같은 입력은 같은 점수(결정론)", () => {
    expect(run(SAMPLE_DEFECT_KO).score).toBe(run(SAMPLE_DEFECT_KO).score);
  });
});

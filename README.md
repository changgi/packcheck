# Packcheck — 패키지 제출 전 점검

`manifest.json` 에 적은 파일과 실제 폴더에 든 파일을 맞대어, **적었는데 없는 파일 · 넣었는데 적지 않은 파일 · 비밀값 이름 · 파일 이름 위생 · 제출 요건**을 세고 고칠 순서를 남기는 정적 웹 도구입니다.
서버가 없습니다. 붙여넣은 manifest·파일 목록은 브라우저를 떠나지 않습니다.

- 라이브: <https://changgi.github.io/packcheck/>
- 원본: 2026-08-31 세션 `b5cc3ca2` 「스킬 스토어 등록 및 제출 준비」 — `manifest.json`·`docs/01_스킬설명서.md`·`scripts/check_mvp.py`(체크리스트에서 "근거 없는 체크"를 잡던 점검 스크립트)
- 라이선스: MIT

## 무엇을 하는가

| 신호 | 세는 법 | 결과 |
|---|---|---|
| 선언한 파일이 없음 | `files[]` 의 경로가 실제 목록에 없음 | 그 경로와 대소문자 다른 후보 |
| 선언하지 않은 파일 | 실제 목록에 있으나 `files[]` 에 없음 | 경로 목록 (README·LICENSE·manifest.json 등은 제외) |
| 제출 메타 요건 | 이름 형식·버전 x.y.z·설명 30~200자·태그 3~10개·작성자·작성일·라이선스 | 항목별 통과/손볼 곳 |
| 진입점과 형식 | `entry` 존재·`files[]` 포함·확장자·깊이 | 값과 판정 |
| 비밀값·개인정보 흔적 | `.env`·`id_rsa`·키 확장자 이름, 본문의 키 모양·전화번호·주민번호 | 경로·종류 |
| 파일 이름 위생 | 공백·한글·역슬래시·특수문자·앞뒤 공백·100자 초과 경로·대소문자만 다른 경로 | 경로 목록 |
| 무게·남은 파일 | `node_modules`·`dist`·캐시·OS 찌꺼기·무거운 확장자·복사본 이름·파일 60개 초과 | 경로 목록 |
| 설명·사용 예·라이선스 | README 미선언/없음, LICENSE, `examples/`, CHANGELOG | 항목 |

점수는 여덟 신호(각 12.5점)의 합입니다. 신호마다 걸린 항목의 심각도(높음 −6 · 보통 −2 · 낮음 −0.8, 신호당 최대 −12.5)로 깎습니다.
등급: A+ ≥97 · A ≥90 · B ≥80 · C ≥70 · D ≥60 · F <60. 파일이 3개보다 적으면 40 이하로 제한합니다.

## 쓰는 법

1. `manifest.json` 본문을 왼쪽 칸에 붙여넣습니다.
2. 파일 목록을 오른쪽 칸에 붙여넣습니다 — 터미널에서 아래를 실행한 결과 그대로면 됩니다.
   ```bash
   find . -type f | sort
   # 또는
   git ls-files
   ```
   `tree` 출력의 가지 기호(`├──`), `./` 접두사, 폴더 줄(끝 `/`)은 걷어냅니다.
3. 「점검하기」 → 점수·여덟 신호·요건표·발견·폴더별 대조·파일 한 줄씩·고칠 순서 세 가지.
4. 「CSV 저장」·「Markdown 저장」·「인쇄 · PDF」로 제출 기록에 붙입니다.

영문판은 `?lang=en` 에서 열립니다. 접속 시간대가 `Asia/Seoul` 이거나 브라우저 언어가 한국어면 한국어로, 아니면 영어로 시작합니다.

## 내장 표본

| 표본 | 내용 | 기대 결과 |
|---|---|---|
| 손볼 곳이 많은 패키지 | 가상 패키지 `travel-plan-mvp-builder 1.2` — 선언 8·실제 14. 빠진 `references/mvp-checklist.md`, 미선언 6건, `.env.local`, `docs/Draft.md`↔`docs/draft.md`, `node_modules/…`, 이름 형식·버전·설명·태그·라이선스 결함 | **50.0 F · 발견 15묶음(22곳)** |
| 정리된 패키지 | 가상 패키지 `palette-kit 1.0.0` — 선언 7·실제 7, README·LICENSE·CHANGELOG·examples 포함 | **100.0 A+ · 발견 0** |

## 판정하지 않는 것

- **파일 내용은 열지 않습니다.** 비밀값은 이름과 manifest 본문으로만 찾으므로, 실제 유출 여부는 확인하지 않습니다.
- 코드 품질·보안 취약점·실행 동작·라이선스 전문의 적합성은 판정하지 않습니다.
- 이름 2~64자·설명 30~200자·태그 3~10개 같은 값은 **이 도구의 실무 기준**이며, 특정 스토어·기관의 규정을 대신하지 않습니다.

## 개발·검증

```bash
export PATH=/workspace/.node/node-v22.23.5-linux-x64/bin:$PATH
NODE_OPTIONS="--require $PWD/scripts/local-dns.cjs" npx vitest run --pool=forks   # 단위 테스트 26
python3 scripts/e2e_check.py --shots snapshots                                    # 화면 실조작 31
python3 harness/check.py --with-e2e --with-audit                                  # H1~H7
python3 scripts/verify_all.py --tag local                                         # design-17 · ui-craft strict · i18n
```

## English

**Packcheck** lines a `manifest.json` up against the file list that is actually in the folder. It counts declared-but-absent files, files present but undeclared, secret-looking names, file-name hygiene (spaces, Korean, case-only duplicates), weight and leftovers, and submission metadata — then puts the fixes in order and exports a report. Eight signals, 100 points, no server: nothing you paste leaves the browser. File contents are never opened, so a secret is judged by name only. Every sample is fictional.

Open the English edition at `?lang=en`.

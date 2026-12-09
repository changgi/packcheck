import { analyze } from './assets/packcheck.js';
import { SAMPLE_DEFECT_KO, SAMPLE_DEFECT_EN, SAMPLE_CLEAN_KO } from './data/samples.js';
for (const [n,s] of [['KO',SAMPLE_DEFECT_KO],['EN',SAMPLE_DEFECT_EN],['CLEAN',SAMPLE_CLEAN_KO]]) {
  const r = analyze(s.manifest, s.tree);
  console.log(n, r.score, r.grade, 'groups', r.findings.length, 'items', r.stats.findings, 'extra', r.stats.extra);
  console.log(' ', Object.entries(r.signals).map(([k,v])=>`${k}:${v.score}/${v.count}`).join(' '));
  console.log(' ', r.findings.map(f=>`${f.signal}.${f.code}x${f.count}`).join(' '));
}

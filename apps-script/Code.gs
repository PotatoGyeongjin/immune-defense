/**
 * @OnlyCurrentDoc  이 스크립트는 자신이 붙어 있는 시트 하나만 읽고 쓴다(권한 범위 최소화).
 */
/**
 * 면역 디펜스 — 학급 결과 자동 수집 (Google Apps Script) · 버전 2
 *
 * 설치 방법
 * 1. 새 구글 시트를 만들고 [확장 프로그램] → [Apps Script]를 연다.
 * 2. 이 파일 내용을 모두 붙여 넣고, 아래 TEACHER_KEY를 나만 아는 값으로 바꾼 뒤 저장한다.
 * 3. [배포] → [새 배포] → 유형: 웹 앱 → 실행 계정: 나, 액세스 권한: 모든 사용자 → 배포
 *    (이미 배포했다면 [배포 관리] → 연필 → 버전: 새 버전 → 배포. URL은 그대로)
 * 4. 나온 웹 앱 URL(https://script.google.com/macros/s/.../exec)을 앱의 교사용 탭에 넣는다.
 *
 * 받는 기록 종류
 *  game  게임 결과        prac  개념 연습 결과      act  미션 노트(활동지) 답
 *  word  도입 질문 단어    post  모둠 공유 글         cmt  모둠 공유 글에 단 댓글
 * 점수·답안(game, prac, act)은 교사 키가 있어야 읽을 수 있고,
 * 같은 반 학생은 단어·모둠 글·댓글(word, post, cmt)만 읽을 수 있다.
 */
const TEACHER_KEY = '여기에-교사용-비밀키';
const SHEET_NAME = 'results';
const HEAD = ['받은 시각', '반', '기록 ID', '종류', '이름', '모둠', '성공', '클리어 웨이브', '점수', '퀴즈 정답', '퀴즈 문항', '개념별 결과(JSON)', '성찰·글', '활동지·대상(JSON)'];
const TYPES = ['game', 'prac', 'act', 'word', 'post', 'cmt'];
const WALL = ['word', 'post', 'cmt'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) { sh = ss.insertSheet(SHEET_NAME); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  else if (sh.getLastColumn() < HEAD.length) sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
  return sh;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
const str_ = (v, n) => String(v == null ? '' : v).slice(0, n);
const num_ = v => (isFinite(+v) ? +v : 0);
const parse_ = s => { try { return JSON.parse(s || '{}'); } catch (err) { return {}; } };

// 학생 앱 → 기록 1건 저장
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  if (!d || !d.id || TYPES.indexOf(d.type) < 0) return json_({ ok: false, error: 'bad data' });
  const tags = {};
  if (d.tags && typeof d.tags === 'object') {
    Object.keys(d.tags).slice(0, 20).forEach(k => {
      const v = d.tags[k];
      if (Array.isArray(v)) tags[str_(k, 30)] = [num_(v[0]), num_(v[1])];
    });
  }
  let extra = '';
  if (d.type === 'act' && d.act && typeof d.act === 'object') extra = str_(JSON.stringify(d.act), 6000);
  if (d.type === 'cmt') extra = str_(d.target, 60);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow([new Date(), str_(d.cls, 20), str_(d.id, 60), d.type, str_(d.name, 20), str_(d.group, 12),
      d.win ? 1 : 0, num_(d.cleared), num_(d.score), num_(d.qc), num_(d.qt), JSON.stringify(tags), str_(d.refl, 3000), extra]);
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}

// ?ping=1 연결 확인 · ?wall=1&cls=… 같은 반 단어·모둠 글·댓글 · ?key=…&cls=… 교사용 전체 기록
function doGet(e) {
  const p = e.parameter || {};
  if (p.ping) return json_({ ok: true, app: 'immune-defense', v: 2 });
  const values = sheet_().getDataRange().getValues().slice(1);
  const inCls = r => !p.cls || String(r[1]) === String(p.cls);
  if (p.wall) {
    if (!p.cls) return json_({ ok: false, error: 'cls' });
    const rows = values.filter(r => inCls(r) && WALL.indexOf(String(r[3])) >= 0)
      .map(r => ({ at: r[0], id: r[2], type: r[3], name: r[4], group: r[5], text: r[12], target: r[3] === 'cmt' ? r[13] : '' }));
    return json_({ ok: true, rows });
  }
  if (p.key !== TEACHER_KEY || TEACHER_KEY === '여기에-교사용-비밀키') return json_({ ok: false, error: 'key' });
  const rows = values.filter(inCls).map(r => ({ at: r[0], cls: r[1], id: r[2], type: r[3], name: r[4], group: r[5], win: !!r[6],
    cleared: r[7], score: r[8], qc: r[9], qt: r[10], tags: parse_(r[11]), refl: r[12], act: r[3] === 'act' ? parse_(r[13]) : null, target: r[3] === 'cmt' ? r[13] : '' }));
  return json_({ ok: true, rows });
}

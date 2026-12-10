/**
 * @OnlyCurrentDoc  이 스크립트는 자신이 붙어 있는 시트 하나만 읽고 쓴다(권한 범위 최소화).
 */
/**
 * 면역 디펜스 — 학급 결과 자동 수집 (Google Apps Script)
 *
 * 설치 방법
 * 1. 새 구글 시트를 만들고 [확장 프로그램] → [Apps Script]를 연다.
 * 2. 이 파일 내용을 모두 붙여 넣고, 아래 TEACHER_KEY를 나만 아는 값으로 바꾼 뒤 저장한다.
 * 3. [배포] → [새 배포] → 유형: 웹 앱 → 실행 계정: 나, 액세스 권한: 모든 사용자 → 배포
 *    (처음 한 번 권한 승인 화면이 나오면 승인한다)
 * 4. 나온 웹 앱 URL(https://script.google.com/macros/s/.../exec)을 앱의 교사용 탭에 넣는다.
 *
 * 학생 앱은 결과를 보내기만 할 수 있고, 결과를 읽으려면 TEACHER_KEY가 있어야 한다.
 */
const TEACHER_KEY = '여기에-교사용-비밀키';
const SHEET_NAME = 'results';
const HEAD = ['받은 시각', '반', '기록 ID', '종류', '이름', '모둠', '성공', '클리어 웨이브', '점수', '퀴즈 정답', '퀴즈 문항', '개념별 결과(JSON)', '성찰'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) { sh = ss.insertSheet(SHEET_NAME); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
const str_ = (v, n) => String(v == null ? '' : v).slice(0, n);
const num_ = v => (isFinite(+v) ? +v : 0);

// 학생 앱 → 결과 1건 저장
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  if (!d || !d.id || (d.type !== 'game' && d.type !== 'prac')) return json_({ ok: false, error: 'bad data' });
  let tags = {};
  if (d.tags && typeof d.tags === 'object') {
    Object.keys(d.tags).slice(0, 20).forEach(k => {
      const v = d.tags[k];
      if (Array.isArray(v)) tags[str_(k, 30)] = [num_(v[0]), num_(v[1])];
    });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow([new Date(), str_(d.cls, 20), str_(d.id, 40), d.type, str_(d.name, 20), str_(d.group, 12),
      d.win ? 1 : 0, num_(d.cleared), num_(d.score), num_(d.qc), num_(d.qt), JSON.stringify(tags), str_(d.refl, 1000)]);
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}

// 교사용 탭 → 반 결과 읽기 (?key=...&cls=...), 연결 확인 (?ping=1)
function doGet(e) {
  const p = e.parameter || {};
  if (p.ping) return json_({ ok: true, app: 'immune-defense' });
  if (p.key !== TEACHER_KEY || TEACHER_KEY === '여기에-교사용-비밀키') return json_({ ok: false, error: 'key' });
  const values = sheet_().getDataRange().getValues().slice(1);
  const rows = values
    .filter(r => !p.cls || String(r[1]) === String(p.cls))
    .map(r => {
      let tags = {};
      try { tags = JSON.parse(r[11] || '{}'); } catch (err) {}
      return { at: r[0], cls: r[1], id: r[2], type: r[3], name: r[4], group: r[5], win: !!r[6],
        cleared: r[7], score: r[8], qc: r[9], qt: r[10], tags, refl: r[12] };
    });
  return json_({ ok: true, rows });
}

// 기능별 사용량 세기 (읽기만 해요, 아무것도 쓰지 않아요). 이름·UID·글 내용은 내보내지 않고 숫자만 내요.
// 사용: node tools/usage-stats.js <club 데이터 JSON 파일>   또는  GOOGLE_APPLICATION_CREDENTIALS=... node tools/usage-stats.js --live
const DAY = 86400000;
const NOW = Date.now();
const D30 = NOW - 30 * DAY;

async function load() {
  const a = process.argv[2];
  if (a && a !== "--live") return JSON.parse(require("fs").readFileSync(a, "utf8"));
  const admin = require(require.resolve("firebase-admin", { paths: [process.cwd() + "/functions", process.cwd()] }));
  admin.initializeApp({ databaseURL: "https://tennis-score-board-93960-default-rtdb.asia-southeast1.firebasedatabase.app" });
  const v = (await admin.database().ref("club").once("value")).val() || {};
  await admin.app().delete();
  return v;
}

const vals = o => (o && typeof o === "object" ? Object.values(o) : []);
const keys = o => (o && typeof o === "object" ? Object.keys(o) : []);
const ts = x => (typeof x === "number" ? x : typeof x === "string" ? Date.parse(x) || 0 : 0);
const at = x => ts(x && (x.at || x.createdAt));

function main(c) {
  const rows = [];
  // [영역, 기능, 전체, 최근30일, 쓴 사람 수, 메모]
  const add = (area, name, total, recent, people, note) => rows.push([area, name, total, recent ?? "-", people ?? "-", note || ""]);
  const uniq = arr => new Set(arr.filter(Boolean)).size;

  const members = c.members || {}, approved = c.approved || {};
  const active = keys(members).filter(u => !(members[u] && members[u].withdrawn));
  const regular = active.filter(u => approved[u]);
  const lastSeen = c.lastSeen || {};
  const seen7 = keys(lastSeen).filter(u => ts(lastSeen[u]) > NOW - 7 * DAY).length;
  const seen30 = keys(lastSeen).filter(u => ts(lastSeen[u]) > D30).length;
  add("회원", "가입 회원(탈퇴 제외) / 정회원", `${active.length} / ${regular.length}`);
  add("회원", "최근 7일 / 30일 접속한 회원", `${seen7} / ${seen30}`);
  add("회원", "프로필 사진 올린 회원", active.filter(u => members[u] && (members[u].photo || members[u].avatar)).length);

  // 모임
  const meets = Object.entries(c.meetings || {}).filter(([k, r]) => k.startsWith("m") && r && r.info);
  const series = vals((c.meetings || {}).series);
  const mAt = r => ts(r.info.createdAt) || ts(r.info.date);
  const kindOf = i => (i.kind === "flash" ? (i.flashType === "mt" ? "mt" : "flash") : "regular");
  const isPriv = i => keys(i.invite).length > 0;
  const groups = {
    "정기 모임": r => kindOf(r.info) === "regular",
    "번개(게임)": r => kindOf(r.info) === "flash" && (r.info.flashType || "game") === "game",
    "번개(훈련)": r => kindOf(r.info) === "flash" && r.info.flashType === "training",
    "엠티 모임": r => kindOf(r.info) === "mt",
    "비공개 번개": r => isPriv(r.info),
    "길드 모임": r => !!(r.info.guildId || keys(r.info.guildIds).length || (Array.isArray(r.info.guildIds) && r.info.guildIds.length)),
    "무산 처리된 모임": r => !!r.info.cancel,
  };
  add("모임", "모임 전체", meets.length, meets.filter(([, r]) => mAt(r) > D30).length, uniq(meets.map(([, r]) => r.info.createdByUid)), "사람 수 = 만든 사람");
  add("모임", "정기모임 반복 설정(시리즈)", series.length);
  for (const [n, f] of Object.entries(groups)) {
    const l = meets.filter(([, r]) => f(r));
    add("모임", n, l.length, l.filter(([, r]) => mAt(r) > D30).length, uniq(l.map(([, r]) => r.info.createdByUid)));
  }
  const allVotes = meets.flatMap(([, r]) => Object.entries(r.votes || {}).map(([u, v]) => ({ u, ...(v || {}) })));
  const attend = allVotes.filter(v => v.status === "attend");
  add("참석", "참석 투표", attend.length, attend.filter(v => ts(v.at) > D30).length, uniq(attend.map(v => v.u)));
  const absent = allVotes.filter(v => v.status && v.status !== "attend");
  add("참석", "불참 투표", absent.length, absent.filter(v => ts(v.at) > D30).length, uniq(absent.map(v => v.u)));
  const byOther = attend.filter(v => v.byUid && v.byUid !== v.u);
  add("참석", "대신 참석 등록(관리자·회원)", byOther.length, byOther.filter(v => ts(v.at) > D30).length, uniq(byOther.map(v => v.byUid)), "사람 수 = 등록해 준 사람");
  const guests = attend.flatMap(v => (v.guests || []).filter(Boolean));
  add("참석", "게스트 데려오기", guests.length, guests.filter(g => ts(g.at) > D30).length, uniq(attend.filter(v => (v.guests || []).length).map(v => v.u)));
  const arrLeave = attend.filter(v => v.arrive || v.leave);
  add("참석", "늦게 와요/일찍 가요 시간", arrLeave.length, null, uniq(arrLeave.map(v => v.u)));
  const withComments = meets.filter(([, r]) => keys(r.comments).length);
  const mComments = meets.flatMap(([, r]) => vals(r.comments));
  add("모임", "모임 댓글", mComments.length, mComments.filter(x => at(x) > D30).length, uniq(mComments.map(x => x.uid)), `댓글 달린 모임 ${withComments.length}개`);
  const mentions = mComments.filter(x => keys(x.mentions).length || (Array.isArray(x.mentions) && x.mentions.length));
  add("모임", "@부르기(모임 댓글)", mentions.length, null, uniq(mentions.map(x => x.uid)));
  const brackets = meets.filter(([, r]) => r.bracket);
  add("대진표", "대진표 만든 모임", brackets.length, brackets.filter(([, r]) => ts(r.info.date) > D30).length, null, `직접 작성 ${brackets.filter(([, r]) => r.bracket.manual).length}개`);
  const scored = meets.filter(([, r]) => keys(r.scores).length);
  add("대진표", "점수 입력한 모임", scored.length, scored.filter(([, r]) => ts(r.info.date) > D30).length, null, `입력된 경기 ${scored.reduce((s, [, r]) => s + keys(r.scores).length, 0)}개`);
  const fee = meets.filter(([, r]) => +r.info.courtFee > 0);
  add("코트비", "코트비 적힌 모임", fee.length, null, null, `자동 계산 ${meets.filter(([, r]) => r.info.courtFeeAuto).length}개`);
  add("코트비", "관리자 코트비 표(등록 코트 수)", keys(c.courtFees).length);
  add("코트비", "회원이 보낸 코트비 등록 요청", keys(c.courtFeeRequests).length);
  const geo = meets.filter(([, r]) => r.info.lat && r.info.lng);
  add("지도", "위치(지도 핀) 있는 모임", geo.length, null, null, "예약 탭 지도 보기에 뜸");
  const carpool = meets.filter(([, r]) => r.carpool && (keys(r.carpool.cars).length || keys(r.carpool.need).length));
  add("엠티", "카풀 쓴 모임", carpool.length, null, null, `운전 ${carpool.reduce((s, [, r]) => s + keys(r.carpool.cars).length, 0)}건`);

  // 소곤소곤
  const posts = vals(c.board);
  const pc = posts.flatMap(p => vals(p && p.comments));
  add("소곤소곤", "글", posts.length, posts.filter(p => at(p) > D30).length, uniq(posts.map(p => p.uid)), `익명 ${posts.filter(p => p.anon).length}개`);
  add("소곤소곤", "댓글", pc.length, pc.filter(x => at(x) > D30).length, uniq(pc.map(x => x.uid)), `익명 ${pc.filter(x => x.anon).length}개`);
  const likes = posts.flatMap(p => keys(p && p.likes));
  add("소곤소곤", "좋아요", likes.length, null, uniq(likes));

  // 공지·팝업·배너
  const notices = vals(c.notices);
  add("공지", "홈 공지", notices.length, notices.filter(n => at(n) > D30).length, null, `중요 ${notices.filter(n => n && n.important).length}개`);
  const popups = vals(c.popups);
  add("관리", "접속 팝업", popups.length, null, null, `본 회원 ${keys(c.popupSeen).length}명`);
  const ads = c.ads || {};
  const adStats = c.adStats || {};
  let views = 0, clicks = 0;
  const viewers = new Set(), clickers = new Set();
  for (const a of vals(adStats)) for (const d of vals(a)) {
    keys(d && d.views).forEach(u => { views++; viewers.add(u); });
    keys(d && d.clicks).forEach(u => { clicks++; clickers.add(u); });
  }
  add("배너", "홈 화면 배너(등록 수)", keys(ads).length);
  add("배너", "배너 노출 / 클릭 (사람·날 기준)", `${views} / ${clicks}`, null, `${viewers.size} / ${clickers.size}`);

  // 길드·우수회원
  const guilds = vals(c.guilds);
  add("길드", "길드", guilds.length, null, null, `우수회원 ${keys(c.vip).length}명, 길드원 합계 ${guilds.reduce((s, g) => s + keys(g && g.members).length, 0)}명`);
  const gp = vals(c.guildPosts).flatMap(vals);
  add("길드", "길드 게시판 글", gp.length, gp.filter(p => at(p) > D30).length, uniq(gp.map(p => p.uid)));

  // 훈련일기
  const diaries = vals(c.diaries);
  const mine = vals(c.diaryMine).flatMap(vals);
  const dc = diaries.flatMap(d => vals(d && d.comments));
  const dl = diaries.flatMap(d => keys(d && d.likes));
  add("훈련일기", "일기(전체 공개)", diaries.length, diaries.filter(d => at(d) > D30).length, uniq(diaries.map(d => d.uid)));
  add("훈련일기", "일기(나만 보기)", mine.length, mine.filter(d => at(d) > D30).length, keys(c.diaryMine).length);
  add("훈련일기", "사진 넣은 일기", keys(c.diaryPhotos).length);
  add("훈련일기", "일기 댓글 / 좋아요", `${dc.length} / ${dl.length}`);
  add("훈련일기", "고칠 점 칩", keys(c.diaryChips).length + keys(c.diaryTags).length);

  // 알림
  const feed = vals(c.feed);
  const byType = {};
  feed.forEach(f => { const t = (f && f.type) || "?"; byType[t] = (byType[t] || 0) + 1; });
  add("알림", "앱 안 알림(종 모양)", feed.length, feed.filter(f => at(f) > D30).length, null, Object.entries(byType).map(([k, v]) => `${k} ${v}`).join(", "));
  add("알림", "푸시 알림 켠 회원", keys(c.pushTokens).length, null, null, "아이폰만");

  console.log(`# SSTC 기능 사용량 (${new Date(NOW + 9 * 3600000).toISOString().slice(0, 16).replace("T", " ")} 한국 시간 기준)\n`);
  console.log("| 영역 | 기능 | 전체 | 최근 30일 | 쓴 사람 | 메모 |\n|---|---|---|---|---|---|");
  rows.forEach(r => console.log("| " + r.join(" | ") + " |"));
}

// 홈 배너 대시보드용: 배너별·날짜별 노출/클릭 수 (사람 수, 이름 없음)
function ads(c) {
  const ads = c.ads || {}, st = c.adStats || {}, meets = c.meetings || {};
  const out = [];
  for (const id of new Set([...keys(ads), ...keys(st)])) {
    const a = ads[id] && typeof ads[id] === "object" ? ads[id] : {};
    if (id === "interval" || id === "on") continue;
    const mi = a.meetingId && meets["m" + a.meetingId] && meets["m" + a.meetingId].info;
    const days = {};
    for (const [d, x] of Object.entries(st[id] || {})) days[d] = [keys(x && x.views).length, keys(x && x.clicks).length];
    const viewers = new Set(), clickers = new Set();
    for (const x of vals(st[id])) { keys(x && x.views).forEach(u => viewers.add(u)); keys(x && x.clicks).forEach(u => clickers.add(u)); }
    out.push({ id, title: a.title || a.top || a.logo || (mi ? `${mi.date} ${mi.place || ""}` : ""), sub: a.sub || "", tag: a.tag || (a.meetingId ? "모집" : ""), meeting: !!a.meetingId,
      enabled: a.enabled !== false && !!ads[id], deleted: !ads[id], start: a.start || "", end: a.end || "", createdAt: a.createdAt || 0, hasUrl: !!a.url, viewers: viewers.size, clickers: clickers.size, days });
  }
  console.log(JSON.stringify({ at: NOW, members: keys(c.members || {}).length, ads: out }));
}

load().then(c => (process.argv.includes("--ads") ? ads(c) : main(c))).catch(e => { console.error("실패:", e.message); process.exit(1); });

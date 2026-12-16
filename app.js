'use strict';
{
// ---------- 工具 ----------
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const r0 = n => Math.round(n);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const RICE_KCAL = 1.30; // 熟米饭 kcal/g

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2200); }
function info(html) { $('#infoBody').innerHTML = html; $('#infoDlg').showModal(); }

// ---------- 存储 ----------
const KEY = 'fatloss.v1';
const PROVIDERS = {
  deepseek: { name: 'DeepSeek', base: 'https://api.deepseek.com', model: 'deepseek-flash' },
  openai:   { name: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  qwen:     { name: '通义千问 (阿里云百炼)', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-vl-plus' },
  custom:   { name: '自定义 (OpenAI 兼容)', base: '', model: '' },
};
const DEFAULT = {
  profile: { sex: 'm', age: '', height: '', weight: '', act: 1.2, deficit: 400 },
  oilFactor: 1.0,
  ai: { provider: 'deepseek', base: PROVIDERS.deepseek.base, model: PROVIDERS.deepseek.model, key: '' },
  plan: { exAvg: 250, meatMeals: 10, rice: 230, vegA: 200, vegB: 350, cook: 'fry', breakfast: false, bkKcal: 300,
          sel: { protein: {}, veg: {}, oil: {} }, price: {}, packs: {} },
  days: {},
};
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { S = {}; }
S = Object.assign(structuredClone(DEFAULT), S);
for (const k of ['profile', 'ai', 'plan']) S[k] = Object.assign(structuredClone(DEFAULT[k]), S[k]);
S.plan.sel = Object.assign({ protein: {}, veg: {}, oil: {} }, S.plan.sel);
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('保存失败：存储已满？先导出备份'); } }
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

let cur = ymd(new Date());
const day = d => (S.days[d] ||= { meals: [], ex: {}, weight: null });

// ---------- 计算 ----------
function latestWeight(upTo) {
  const ks = Object.keys(S.days).filter(k => k <= upTo && S.days[k].weight).sort();
  return ks.length ? S.days[ks.at(-1)].weight : num(S.profile.weight);
}
function bmr(d) {
  const p = S.profile, w = latestWeight(d || ymd(new Date())), h = num(p.height), a = num(p.age);
  if (!w || !h || !a) return 0;
  return 10 * w + 6.25 * h - 5 * a + (p.sex === 'f' ? -161 : 5);
}
const baseBurn = d => bmr(d) * num(S.profile.act, 1.2);
function mealKcal(m) {
  let k = 0;
  for (const it of m.items) k += num(it.g) * num(it.k) / 100;
  k += num(m.oil) * 9;
  if (m.riceOn) k += num(m.rice) * RICE_KCAL;
  return k;
}
function mealMacros(m) {
  const t = { p: 0, f: num(m.oil), c: 0 };
  for (const it of m.items) { const g = num(it.g) / 100; t.p += g * num(it.p); t.f += g * num(it.f); t.c += g * num(it.c); }
  if (m.riceOn) { t.p += num(m.rice) * 0.027; t.c += num(m.rice) * 0.28; }
  return t;
}
function daySummary(d) {
  const D = S.days[d] || { meals: [], ex: {} };
  const intake = D.meals.reduce((a, m) => a + mealKcal(m), 0);
  const base = baseBurn(d), ex = num(D.ex?.kcal);
  return { intake, base, ex, out: base + ex, deficit: base + ex - intake, logged: D.meals.length > 0, weight: D.weight };
}
function estOil(items, cookId) {
  const c = COOK.find(x => x.id === cookId) || COOK[4];
  const g = items.reduce((a, it) => a + (/米饭|rice/i.test(it.name) ? 0 : num(it.g)), 0);
  return Math.round(g * c.oil / 100 * num(S.oilFactor, 1) * 10) / 10;
}

// ---------- 导航 ----------
const TITLES = { today: '今天', chart: '图表', shop: '每周选购', set: '设置' };
let view = 'today';
function go(v) {
  view = v;
  $$('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
  $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#title').textContent = TITLES[v];
  $('#datenav').style.visibility = v === 'today' ? 'visible' : 'hidden';
  if (v === 'today') renderToday();
  if (v === 'chart') renderCharts();
  if (v === 'shop') renderShop();
  if (v === 'set') renderSettings();
  window.scrollTo(0, 0);
}
$$('.tabbar button').forEach(b => b.onclick = () => go(b.dataset.v));

// ---------- 今天 ----------
function renderToday() {
  const today = ymd(new Date());
  $('#dLabel').textContent = cur === today ? '今天' : cur === addDays(today, -1) ? '昨天' : cur.slice(5).replace('-', '/');
  $('#dNext').disabled = cur >= today;
  const s = daySummary(cur), target = num(S.profile.deficit, 400), D = day(cur);
  const has = bmr(cur) > 0;
  $('#defNum').textContent = has ? r0(s.deficit) : '—';
  $('#defNote').textContent = !has ? '先到「设置」填身高、体重、年龄' :
    s.deficit >= target ? `已达到目标 ${target}，还可吃约 ${r0(s.deficit - target)} kcal` :
    s.deficit >= 0 ? `离目标 ${target} 还差 ${r0(target - s.deficit)}` : `今天超出消耗 ${r0(-s.deficit)} kcal`;
  $('#defNum').style.color = !has ? '' : s.deficit >= target ? 'var(--good)' : s.deficit >= 0 ? 'var(--mid)' : 'var(--bad)';
  $('#sIn').textContent = r0(s.intake); $('#sBase').textContent = r0(s.base); $('#sEx').textContent = r0(s.ex);
  // 环：摄入 / (总消耗 - 目标)
  const budget = Math.max(1, s.out - target), frac = Math.min(1.2, s.intake / budget), C = 2 * Math.PI * 50;
  $('#ring').innerHTML = `<circle cx="60" cy="60" r="50" fill="none" stroke="var(--soft)" stroke-width="12"/>
    <circle cx="60" cy="60" r="50" fill="none" stroke="${frac > 1 ? 'var(--bad)' : 'var(--acc)'}" stroke-width="12" stroke-linecap="round"
      stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.min(1, frac))}" transform="rotate(-90 60 60)"/>
    <text x="60" y="56" text-anchor="middle" font-size="13" fill="var(--muted)">可吃</text>
    <text x="60" y="76" text-anchor="middle" font-size="18" font-weight="700" fill="var(--ink)">${has ? r0(budget - s.intake) : '—'}</text>`;
  const meals = D.meals;
  $('#mealList').innerHTML = meals.length ? meals.map((m, i) => {
    const mc = mealMacros(m);
    return `<button class="meal" data-i="${i}">${m.thumb ? `<img src="${esc(m.thumb)}" alt="">` : ''}
      <div class="mi"><b>${esc(m.type)}</b> <span class="muted small">${esc(m.time || '')}</span><br>
      <span class="small muted">${esc(m.items.map(x => x.name).join('、') || '—')}${m.riceOn ? '、米饭' : ''}</span><br>
      <span class="small muted">蛋白 ${r0(mc.p)}g · 脂肪 ${r0(mc.f)}g（含油 ${num(m.oil)}g）</span></div>
      <div class="mk">${r0(mealKcal(m))} kcal</div></button>`;
  }).join('') : '<div class="empty">还没有记录。拍一下准备下锅的食材就行。</div>';
  $$('#mealList .meal').forEach(b => b.onclick = () => openMeal(+b.dataset.i));
  $('#exSteps').value = D.ex.steps ?? ''; $('#exKcal').value = D.ex.kcal ?? '';
  $('#exWorkouts').textContent = (D.ex.workouts || []).map(w => `${w.name} ${w.minutes ? w.minutes + '分钟 ' : ''}${w.kcal ?? ''}kcal`).join('；');
  $('#wIn').value = D.weight ?? '';
  const prevW = latestWeight(addDays(cur, -1));
  $('#wHint').textContent = D.weight && prevW ? `比上次 ${D.weight - prevW >= 0 ? '+' : ''}${(D.weight - prevW).toFixed(1)} kg` : '每天同一时间称，看趋势别看单日。';
}
$('#dPrev').onclick = () => { cur = addDays(cur, -1); renderToday(); };
$('#dNext').onclick = () => { cur = addDays(cur, 1); renderToday(); };
$('#dLabel').onclick = () => { cur = ymd(new Date()); renderToday(); };
$('#exSteps').onchange = e => { day(cur).ex.steps = e.target.value === '' ? null : num(e.target.value); save(); };
$('#exKcal').onchange = e => { day(cur).ex.kcal = e.target.value === '' ? null : num(e.target.value); save(); renderToday(); };
$('#wIn').onchange = e => { day(cur).weight = e.target.value === '' ? null : num(e.target.value); save(); renderToday(); };

// ---------- 图片 ----------
function loadImage(file, max) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = r0(img.width * k); c.height = r0(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('图片读不出来，换一张试试')); };
    img.src = url;
  });
}

// ---------- AI ----------
async function askVision(prompt, dataUrl) {
  const a = S.ai;
  if (!a.key) throw new Error('还没填 API Key：到「设置 → AI 识图」填上');
  const base = (a.base || '').replace(/\/+$/, '');
  let res;
  try {
    res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.key },
      body: JSON.stringify({ model: a.model, temperature: 0.2, messages: [{ role: 'user', content: [
        { type: 'text', text: prompt }, ...(dataUrl ? [{ type: 'image_url', image_url: { url: dataUrl } }] : []) ] }] }),
    });
  } catch (e) { throw new Error('连不上接口（网络问题，或该服务商不允许网页直接调用）'); }
  const txt = await res.text();
  if (!res.ok) {
    let m = txt; try { m = JSON.parse(txt).error?.message || txt; } catch {}
    throw new Error(`接口返回 ${res.status}：${String(m).slice(0, 200)}`);
  }
  const out = JSON.parse(txt).choices?.[0]?.message?.content || '';
  return out;
}
function pickJson(s) {
  const t = String(s).replace(/```(json)?/g, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('AI 没有按格式回答，请重试或手动输入');
  return JSON.parse(t.slice(a, b + 1));
}
const FOOD_PROMPT = `你是营养师。照片里是一顿饭准备烹饪的原材料（也可能是做好的菜）。请识别每种食材并估计重量。
要求：
1. 重量按「生重、可食部分」估计，单位克；包装上如果能看到重量就用包装重量。
2. 给出每 100 克的热量(kcal)、蛋白质、脂肪、碳水(克)，按常见数据。
3. 不要包含食用油（油由用户另算）。如果看到米饭单独列出，名字写"米饭"。
4. cook 从 raw/steam/boil/light/fry/deep 中选最可能的做法（看不出就写 fry）。
只输出 JSON，不要别的文字：
{"items":[{"name":"鸡胸肉","grams":150,"kcal":106,"protein":24,"fat":1.3,"carbs":0}],"cook":"fry","note":"一句话说明不确定的地方"}`;
const EX_PROMPT = `这是华为运动健康 App 的截图。读出当天数据，只输出 JSON：
{"date":"YYYY-MM-DD 或 null","steps":数字或null,"active_kcal":活动热量千卡数字或null,"workouts":[{"name":"跑步","minutes":30,"kcal":250}]}
active_kcal 取「活动热量/卡路里」那一项（不是总热量、不含基础代谢）。看不到的写 null。`;

// ---------- 餐食编辑 ----------
let M = null, editIdx = -1;
function nowHM() { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function guessType() { const h = new Date().getHours(); return h < 10 ? '早餐' : h < 16 ? '午餐' : '晚餐'; }
function newMeal() { return { id: uid(), type: guessType(), time: nowHM(), items: [], cook: S.plan.cook || 'fry', oil: 0, oilAuto: true, riceOn: true, rice: S.plan.rice, thumb: '' }; }
function openMeal(i, preset) {
  editIdx = i ?? -1;
  M = i >= 0 ? structuredClone(day(cur).meals[i]) : (preset || newMeal());
  $('#mealDlgTitle').textContent = i >= 0 ? '编辑这餐' : '记一餐';
  $('#mDel').hidden = !(i >= 0);
  $('#mealImg').hidden = !M.thumb; if (M.thumb) $('#mealImg').src = M.thumb;
  $('#aiStatus').hidden = true;
  $('#mType').value = M.type; $('#mCook').value = M.cook;
  $('#mRiceOn').checked = M.riceOn; $('#mRice').value = M.rice;
  drawItems(); $('#mealDlg').showModal();
}
function drawItems() {
  $('#mItems').innerHTML = M.items.length ? `<div class="itemHead"><span>食材</span><span>克</span><span>kcal/100g</span><span></span></div>` +
    M.items.map((it, i) => `<div class="item" data-i="${i}">
      <input data-k="name" value="${esc(it.name)}" aria-label="食材名">
      <input data-k="g" type="number" inputmode="decimal" value="${esc(it.g)}" aria-label="克数">
      <input data-k="k" type="number" inputmode="decimal" value="${esc(it.k)}" aria-label="每100克热量">
      <button type="button" class="x" aria-label="删除">✕</button></div>`).join('')
    : '<div class="empty small">还没有食材</div>';
  $$('#mItems .item').forEach(row => {
    const it = M.items[+row.dataset.i];
    row.querySelectorAll('input').forEach(inp => inp.oninput = () => { it[inp.dataset.k] = inp.dataset.k === 'name' ? inp.value : num(inp.value); recalc(); });
    row.querySelector('.x').onclick = () => { M.items.splice(+row.dataset.i, 1); drawItems(); };
  });
  recalc();
}
function recalc() {
  if (M.oilAuto) { M.oil = estOil(M.items, M.cook); $('#mOil').value = M.oil; }
  const c = COOK.find(x => x.id === M.cook);
  $('#mOilNote').textContent = `${c?.name || ''}：按食材重量估油，系数 ${S.oilFactor}。${M.oilAuto ? '' : '（已手动改过）'}`;
  const mc = mealMacros(M);
  $('#mTotal').textContent = `合计 ${r0(mealKcal(M))} kcal · 蛋白 ${r0(mc.p)}g · 脂肪 ${r0(mc.f)}g · 碳水 ${r0(mc.c)}g`;
}
$('#mCook').innerHTML = COOK.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
$('#pCook').innerHTML = $('#mCook').innerHTML;
$('#foodList').innerHTML = FOODS.map(f => `<option value="${esc(f[0])}">`).join('');
$('#mType').onchange = e => M.type = e.target.value;
$('#mCook').onchange = e => { M.cook = e.target.value; M.oilAuto = true; recalc(); };
$('#mOil').oninput = e => { M.oil = num(e.target.value); M.oilAuto = false; recalc(); };
$('#mRiceOn').onchange = e => { M.riceOn = e.target.checked; recalc(); };
$('#mRice').oninput = e => { M.rice = num(e.target.value); recalc(); };
$('#mAdd').onclick = () => {
  const name = $('#mSearch').value.trim(); if (!name) return;
  const f = FOODS.find(x => x[0] === name) || FOODS.find(x => x[0].includes(name) || name.includes(x[0]));
  if (f && f[0] === '熟米饭') { M.riceOn = true; $('#mRiceOn').checked = true; $('#mSearch').value = ''; recalc(); return; }
  M.items.push(f ? { name, g: 100, k: f[1], p: f[2], f: f[3], c: f[4] } : { name, g: 100, k: 100, p: 0, f: 0, c: 0 });
  $('#mSearch').value = ''; drawItems();
  if (!f) toast('没找到这个食材，请自己填每100克热量');
};
$('#mSave').onclick = () => {
  const D = day(cur);
  if (editIdx >= 0) D.meals[editIdx] = M; else D.meals.push(M);
  save(); $('#mealDlg').close(); renderToday(); toast('已保存');
};
$('#mDel').onclick = () => { day(cur).meals.splice(editIdx, 1); save(); $('#mealDlg').close(); renderToday(); };
$('#mealManual').onclick = () => openMeal(-1);

$('#mealPhoto').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  const m = newMeal();
  let big;
  try { big = await loadImage(file, 1280); m.thumb = await loadImage(file, 160); }
  catch (err) { toast(err.message); return; }
  openMeal(-1, m);
  const st = $('#aiStatus'); st.hidden = false; st.className = 'status'; st.textContent = 'AI 正在识别食材…（约 5–20 秒）';
  try {
    const j = pickJson(await askVision(FOOD_PROMPT, big));
    if (M !== m) return;
    M.items = (j.items || []).filter(x => !/米饭|rice/i.test(x.name)).map(x => ({ name: x.name, g: r0(num(x.grams)), k: num(x.kcal), p: num(x.protein), f: num(x.fat), c: num(x.carbs) }));
    const hasRice = (j.items || []).find(x => /米饭|rice/i.test(x.name));
    if (hasRice) { M.riceOn = true; M.rice = r0(num(hasRice.grams, S.plan.rice)); $('#mRice').value = M.rice; $('#mRiceOn').checked = true; }
    if (COOK.some(c => c.id === j.cook)) { M.cook = j.cook; $('#mCook').value = j.cook; }
    st.textContent = '识别完成，请核对克数和做法再保存。' + (j.note ? ' AI 备注：' + j.note : '');
    drawItems();
  } catch (err) { st.className = 'status err'; st.textContent = err.message + '。可以手动添加食材。'; }
};

$('#exPhoto').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  toast('正在识别截图…');
  try {
    const j = pickJson(await askVision(EX_PROMPT, await loadImage(file, 1600)));
    let target = cur;
    if (j.date && /^\d{4}-\d{2}-\d{2}$/.test(j.date) && j.date !== cur && j.date <= ymd(new Date())) {
      target = j.date; toast(`截图日期是 ${j.date}，已记到那天`);
    } else toast('已读取，请核对');
    const ex = day(target).ex;
    if (j.steps != null) ex.steps = r0(num(j.steps));
    if (j.active_kcal != null) ex.kcal = r0(num(j.active_kcal));
    ex.workouts = Array.isArray(j.workouts) ? j.workouts.map(w => ({ name: String(w.name || '运动'), minutes: w.minutes ?? null, kcal: w.kcal ?? null })) : [];
    cur = target; save(); renderToday();
  } catch (err) { info(`<p>${esc(err.message)}</p><p class="muted small">可以直接在运动卡片里手动填。</p>`); }
};

// ---------- 图表 ----------
let range = 30;
$$('#rangeChips button').forEach(b => b.onclick = () => { range = +b.dataset.r; $$('#rangeChips button').forEach(x => x.classList.toggle('on', x === b)); renderCharts(); });
function series() {
  const end = ymd(new Date()), out = [];
  for (let i = range - 1; i >= 0; i--) { const d = addDays(end, -i); out.push({ d, ...daySummary(d) }); }
  return out;
}
function niceRange(lo, hi, n = 4) {
  if (lo === hi) { lo -= 1; hi += 1; }
  const step0 = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(step0)), step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= step0);
  return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step };
}
function drawChart(box, data, kind) {
  let svg = box.querySelector('svg'); if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); box.append(svg); }
  const W = box.clientWidth, H = box.clientHeight, narrow = W < 420;
  if (W < 80 || H < 80) return;
  const P = { l: 40, r: kind === 'A' ? 40 : 10, t: 12, b: 24 }, iw = W - P.l - P.r, ih = H - P.t - P.b, n = data.length, bw = iw / n;
  const target = num(S.profile.deficit, 400);
  let html = '', yL;
  const X = i => P.l + bw * i + bw / 2;
  if (kind === 'A') {
    const vals = data.filter(x => x.logged).map(x => x.deficit);
    yL = niceRange(Math.min(0, ...vals, -100), Math.max(target + 100, ...vals));
    const Y = v => P.t + ih * (yL.hi - v) / (yL.hi - yL.lo);
    for (let v = yL.lo; v <= yL.hi + 1e-9; v += yL.step) html += `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${P.l - 4}" y="${Y(v) + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${r0(v)}</text>`;
    html += `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(target)}" y2="${Y(target)}" stroke="var(--good)" stroke-dasharray="4 3"/>`;
    data.forEach((x, i) => { if (!x.logged) return;
      const c = x.deficit >= target ? 'var(--good)' : x.deficit >= 0 ? 'var(--mid)' : 'var(--bad)';
      const y0 = Y(0), y1 = Y(x.deficit), w = Math.max(2, bw * 0.62);
      html += `<rect x="${X(i) - w / 2}" y="${Math.min(y0, y1)}" width="${w}" height="${Math.max(1, Math.abs(y1 - y0))}" rx="2" fill="${c}"/>`; });
    const ws = data.map((x, i) => [i, x.weight]).filter(p => p[1]);
    if (ws.length) {
      const wr = niceRange(Math.min(...ws.map(p => p[1])) - 0.5, Math.max(...ws.map(p => p[1])) + 0.5);
      const YW = v => P.t + ih * (wr.hi - v) / (wr.hi - wr.lo);
      for (let v = wr.lo; v <= wr.hi + 1e-9; v += wr.step) html += `<text x="${W - P.r + 4}" y="${YW(v) + 4}" font-size="10" fill="var(--brand)">${+v.toFixed(1)}</text>`;
      html += `<polyline fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round" points="${ws.map(p => `${X(p[0])},${YW(p[1])}`).join(' ')}"/>`;
      if (ws.length < 40) html += ws.map(p => `<circle cx="${X(p[0])}" cy="${YW(p[1])}" r="3" fill="var(--card)" stroke="var(--brand)" stroke-width="2"/>`).join('');
    }
  } else {
    const vals = data.filter(x => x.logged).flatMap(x => [x.intake, x.out]);
    yL = niceRange(0, Math.max(2000, ...vals));
    const Y = v => P.t + ih * (yL.hi - v) / (yL.hi - yL.lo);
    for (let v = yL.lo; v <= yL.hi + 1e-9; v += yL.step) html += `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${P.l - 4}" y="${Y(v) + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${r0(v)}</text>`;
    const w = Math.max(1.5, bw * 0.36);
    data.forEach((x, i) => { if (!x.logged) return;
      html += `<rect x="${X(i) - w}" y="${Y(x.intake)}" width="${w}" height="${Y(0) - Y(x.intake)}" rx="1.5" fill="var(--acc)"/>`;
      html += `<rect x="${X(i)}" y="${Y(x.out)}" width="${w}" height="${Y(0) - Y(x.out)}" rx="1.5" fill="var(--muted)" opacity=".55"/>`;
      html += `<line x1="${X(i) - bw / 2 + 1}" x2="${X(i) + bw / 2 - 1}" y1="${Y(x.out - target)}" y2="${Y(x.out - target)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="3 2"/>`; });
  }
  const every = Math.ceil(n / (narrow ? 5 : 8));
  data.forEach((x, i) => { if ((n - 1 - i) % every === 0) html += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="var(--muted)">${x.d.slice(5).replace('-', '/')}</text>`; });
  html += `<rect x="${P.l}" y="0" width="${iw}" height="${H}" fill="transparent" class="hit"/>`;
  svg.innerHTML = html;
  let tip = box.querySelector('.tip'); if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; box.append(tip); }
  svg.querySelector('.hit').onpointermove = svg.querySelector('.hit').onpointerdown = ev => {
    const rc = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((ev.clientX - rc.left - P.l) / bw))), x = data[i];
    tip.hidden = false;
    tip.innerHTML = `<b>${x.d}</b><br>${x.logged ? `摄入 ${r0(x.intake)} · 消耗 ${r0(x.out)}<br>赤字 ${r0(x.deficit)}` : '没有饮食记录'}${x.weight ? `<br>体重 ${x.weight} kg` : ''}`;
    tip.style.left = Math.min(W - tip.offsetWidth - 2, Math.max(0, X(i) - tip.offsetWidth / 2)) + 'px';
  };
  svg.onpointerleave = () => tip.hidden = true;
}
const chartRO = new ResizeObserver(() => { if (view === 'chart') drawCharts(); });
chartRO.observe($('#figA'));
function drawCharts() { const d = series(); drawChart($('#figA'), d, 'A'); drawChart($('#figB'), d, 'B'); }
function renderCharts() {
  const d = series(), lg = d.filter(x => x.logged);
  const avg = lg.length ? lg.reduce((a, x) => a + x.deficit, 0) / lg.length : 0, tot = lg.reduce((a, x) => a + x.deficit, 0);
  const ws = d.filter(x => x.weight);
  const dw = ws.length > 1 ? ws.at(-1).weight - ws[0].weight : null;
  $('#chartStats').innerHTML = `<div class="stat"><span>平均每日赤字</span><b>${lg.length ? r0(avg) : '—'}</b></div>
    <div class="stat"><span>理论减脂</span><b>${lg.length ? (tot / 7700).toFixed(2) + 'kg' : '—'}</b></div>
    <div class="stat"><span>实际体重变化</span><b>${dw == null ? '—' : (dw > 0 ? '+' : '') + dw.toFixed(1) + 'kg'}</b></div>`;
  drawCharts();
}

// ---------- 选购 ----------
let shopTab = 'protein', sortBy = 'value';
const price = it => num(S.plan.price[it.id], it.price);
function metrics(cat, it) {
  const y = it.yield || 1;
  if (cat === 'protein') return { value: it.p / it.kcal * 100, vLabel: `${(it.p / it.kcal * 100).toFixed(1)}g 蛋白/100kcal`,
    cost: price(it) / (it.pack * y * it.p / 100) * 100, cLabel: `£${(price(it) / (it.pack * y * it.p / 100) * 100).toFixed(2)}/100g蛋白` };
  if (cat === 'veg') { const v = (it.fib * 2 + it.p) / it.kcal * 100;
    return { value: v, vLabel: `${it.kcal}kcal/100g · 纤维 ${it.fib}g`, cost: price(it) / (it.pack * y) * 1000, cLabel: `£${(price(it) / (it.pack * y) * 1000).toFixed(2)}/kg` }; }
  return { value: it.q, vLabel: it.note, cost: price(it) / it.pack * 1000, cLabel: `£${(price(it) / it.pack * 1000).toFixed(2)}/L` };
}
function ranked(cat) {
  const L = ALDI[cat].map(it => ({ it, ...metrics(cat, it) }));
  const byV = [...L].sort((a, b) => b.value - a.value), byC = [...L].sort((a, b) => a.cost - b.cost);
  L.forEach(x => { x.rv = byV.indexOf(x); x.rc = byC.indexOf(x); });
  const maxV = Math.max(...L.map(x => x.value)), minC = Math.min(...L.map(x => x.cost));
  L.forEach(x => { x.pv = x.value / maxV; x.pc = minC / x.cost; });
  return sortBy === 'value' ? byV : sortBy === 'price' ? byC : [...L].sort((a, b) => (a.rv + a.rc) - (b.rv + b.rc));
}
$$('#shopTabs button').forEach(b => b.onclick = () => { shopTab = b.dataset.t; $$('#shopTabs button').forEach(x => x.classList.toggle('on', x === b)); drawShopList(); });
$$('#sortChips button').forEach(b => b.onclick = () => { sortBy = b.dataset.s; $$('#sortChips button').forEach(x => x.classList.toggle('on', x === b)); drawShopList(); });
function drawShopList() {
  const sel = S.plan.sel[shopTab];
  const L = ranked(shopTab);
  $('#shopList').innerHTML = L.map((x, i) => { const it = x.it, on = sel[it.id] != null;
    return `<div class="prod ${on ? 'sel' : ''}" data-id="${it.id}">
      <div class="ph"><input type="checkbox" ${on ? 'checked' : ''} aria-label="选择 ${esc(it.name)}">
        <div class="pn"><b>${i + 1}.</b> ${esc(it.name)}${it.est ? '<span class="est">估价</span>' : ''}<div class="pp">${it.pack}${shopTab === 'oil' ? 'ml' : 'g'} 装${it.yield ? ` · 可食约${r0(it.yield * 100)}%` : ''}</div></div>
        <label class="pp">£<input class="pricein" type="number" step="0.01" value="${price(it)}" aria-label="价格"></label></div>
      <div class="bars"><span>减脂</span><div class="bar"><i style="width:${r0(x.pv * 100)}%"></i></div><span>${esc(x.vLabel)}</span>
        <span>价格</span><div class="bar pr"><i style="width:${r0(x.pc * 100)}%"></i></div><span>${esc(x.cLabel)}</span></div>
      ${on && shopTab !== 'oil' ? `<div class="ratio"><span>比例</span><input type="range" min="1" max="5" value="${sel[it.id]}"><b>${sel[it.id]}</b></div>` : ''}
    </div>`; }).join('');
  $$('#shopList .prod').forEach(el => {
    const id = el.dataset.id;
    el.querySelector('input[type=checkbox]').onchange = e => {
      if (shopTab === 'oil') S.plan.sel.oil = {};
      if (e.target.checked) S.plan.sel[shopTab][id] = 1; else delete S.plan.sel[shopTab][id];
      delete S.plan.packs[id]; save(); drawShopList(); calcPlan();
    };
    el.querySelector('.pricein').onchange = e => { S.plan.price[id] = num(e.target.value); save(); drawShopList(); calcPlan(); };
    const rg = el.querySelector('input[type=range]');
    if (rg) rg.oninput = () => { S.plan.sel[shopTab][id] = +rg.value; rg.nextElementSibling.textContent = rg.value; delete S.plan.packs[id]; save(); calcPlan(); };
  });
}
const PF = [['pDef', 'deficit', 'profile'], ['pEx', 'exAvg'], ['pMeat', 'meatMeals'], ['pRice', 'rice'], ['pVegA', 'vegA'], ['pVegB', 'vegB'], ['pBkK', 'bkKcal']];
function renderShop() {
  const lg = []; for (let i = 1; i <= 7; i++) { const e = S.days[addDays(ymd(new Date()), -i)]?.ex?.kcal; if (e != null) lg.push(e); }
  $('#pEx').placeholder = lg.length ? `近7天平均 ${r0(lg.reduce((a, b) => a + b, 0) / lg.length)}` : '';
  PF.forEach(([id, k, o]) => { $('#' + id).value = (o ? S.profile : S.plan)[k]; $('#' + id).onchange = e => { (o ? S.profile : S.plan)[k] = num(e.target.value); save(); calcPlan(); }; });
  $('#pCook').value = S.plan.cook; $('#pCook').onchange = e => { S.plan.cook = e.target.value; save(); calcPlan(); };
  $('#pBk').checked = S.plan.breakfast; $('#pBk').onchange = e => { S.plan.breakfast = e.target.checked; save(); calcPlan(); };
  drawShopList(); calcPlan();
  $('#shopSrc').innerHTML = `价格来自 Aldi UK 官网（${ALDI_DATE} 查询，曼彻斯特门店以店内为准）。标「估价」的是没查到官网价的常见商品。点价格可以改。营养数据为常见生重参考值。`;
}
function allocate(cat, gramsTotal) {
  // 按比例分配可食克数 → 换算成整包 → 返回实际可食克数
  const sel = S.plan.sel[cat], ids = Object.keys(sel), sum = ids.reduce((a, id) => a + sel[id], 0);
  const L = ids.map(id => {
    const it = ALDI[cat].find(x => x.id === id); if (!it) return null;
    const y = it.yield || 1, want = gramsTotal * sel[id] / sum;
    return { it, y, want, auto: Math.max(1, Math.floor(want / y / it.pack)) };
  }).filter(Boolean);
  // 贪心补包：总量差距大于半包时，给缺口最大的那种再加一包
  const tot = () => L.reduce((a, x) => a + x.auto * x.it.pack * x.y, 0);
  for (let g = 0; g < 60 && L.length; g++) {
    const j = L.reduce((b, x) => (x.want - x.auto * x.it.pack * x.y) > (b.want - b.auto * b.it.pack * b.y) ? x : b);
    if (gramsTotal - tot() > 0.5 * j.it.pack * j.y) j.auto++; else break;
  }
  return L.map(x => { const packs = S.plan.packs[x.it.id] ?? x.auto;
    return { ...x, packs, edible: packs * x.it.pack * x.y, cost: packs * price(x.it) }; });
}
function calcPlan() {
  const P = S.plan, out = $('#shopResult');
  const b = bmr();
  if (!b) { out.innerHTML = '<div class="warn">先到「设置」填身高、体重、年龄，才能算出每周该吃多少。</div>'; $('#pMeals').textContent = ''; return; }
  $('#pBkWrap').hidden = !P.breakfast;
  const mains = 14, meat = Math.max(0, Math.min(mains, r0(P.meatMeals))), veg = mains - meat;
  $('#pMeals').textContent = `每周 ${mains + (P.breakfast ? 7 : 0)} 顿：${meat} 顿有肉、${veg} 顿素食+米饭${P.breakfast ? '、7 顿早餐（内容另定，只扣热量）' : ''}。素食餐请分散在 ${veg} 天。`;
  const cook = COOK.find(c => c.id === P.cook) || COOK[4], oilRate = cook.oil / 100 * num(S.oilFactor, 1); // g油/g食材
  const dailyOut = b * num(S.profile.act, 1.2) + num(P.exAvg);
  const weekBudget = 7 * (dailyOut - num(S.profile.deficit, 400));
  const riceK = mains * num(P.rice) * RICE_KCAL, bkK = P.breakfast ? 7 * num(P.bkKcal) : 0;
  const selP = Object.keys(P.sel.protein), selV = Object.keys(P.sel.veg), selO = Object.keys(P.sel.oil);
  const vegTotal = meat * num(P.vegA) + veg * num(P.vegB);
  // 蔬菜：按比例的平均 kcal/g
  const vAlloc0 = selV.length ? allocate('veg', vegTotal) : [];
  const vegKcalPerG = vAlloc0.length ? vAlloc0.reduce((a, x) => a + x.want * x.it.kcal / 100, 0) / vegTotal : 0.3;
  const vegK = vegTotal * (vegKcalPerG + oilRate * 9);
  const pAlloc0 = selP.length ? allocate('protein', 1000) : [];
  const pKcalPerG = pAlloc0.length ? pAlloc0.reduce((a, x) => a + x.want * x.it.kcal / 100, 0) / 1000 : 1.3;
  const remain = weekBudget - riceK - bkK - vegK;
  let meatTotal = meat ? remain / (pKcalPerG + oilRate * 9) : 0;
  const perMeal = meat ? meatTotal / meat : 0;
  let warn = '';
  if (meat && perMeal > 300) { warn = `按目标算每顿肉可以吃到 ${r0(perMeal)}g，太多了，已按每顿 300g 计算。多出来的热量可以留给水果、酸奶或早餐。`; meatTotal = 300 * meat; }
  if (meat && perMeal < 80) { warn = `按当前目标，每顿肉只剩 ${r0(Math.max(0, perMeal))}g，太少会饿。建议把赤字目标调小，或减少米饭/用油，或多运动。已按每顿 80g 计算。`; meatTotal = 80 * meat; }
  const pA = selP.length ? allocate('protein', meatTotal) : [], vA = selV.length ? allocate('veg', vegTotal) : [];
  const meatReal = pA.reduce((a, x) => a + x.edible, 0), vegReal = vA.reduce((a, x) => a + x.edible, 0);
  const kP = pA.reduce((a, x) => a + x.edible * x.it.kcal / 100, 0) || meatTotal * pKcalPerG;
  const kV = vA.reduce((a, x) => a + x.edible * x.it.kcal / 100, 0) || vegTotal * vegKcalPerG;
  const oilG = ((meatReal || meatTotal) + (vegReal || vegTotal)) * oilRate;
  const weekIn = riceK + bkK + kP + kV + oilG * 9;
  const realDef = dailyOut - weekIn / 7;
  const protG = pA.reduce((a, x) => a + x.edible * x.it.p / 100, 0);
  // 每顿分配：按可食克数比例分配有肉顿数
  // 顿数分配：让每顿的肉量尽量接近（最大每顿量最小化）
  const meals = pA.map(x => ({ x, n: 0 }));
  if (meals.length && meat) {
    meals.forEach(m => m.n = Math.max(1, Math.round(m.x.edible / (meatReal / meat))));
    const per = m => m.x.edible / m.n;
    for (let g = 0; g < 50; g++) {
      const s = meals.reduce((a, m) => a + m.n, 0); if (s === meat) break;
      if (s < meat) meals.reduce((b, m) => per(m) > per(b) ? m : b).n++;
      else { const c = meals.filter(m => m.n > 1); if (!c.length) break; const nx = m => m.x.edible / (m.n - 1); c.reduce((b, m) => nx(m) < nx(b) ? m : b).n--; }
    }
  }
  const row = (x, extra) => `<tr><td>${esc(x.it.name)}${x.it.est ? '<span class="est">估价</span>' : ''}</td>
    <td class="n"><button type="button" class="ghost pk" data-id="${x.it.id}" data-d="-1" aria-label="减一包">−</button>${x.packs}<button type="button" class="ghost pk" data-id="${x.it.id}" data-d="1" aria-label="加一包">＋</button></td>
    <td class="n">${r0(x.packs * x.it.pack)}g</td><td>${extra}</td><td class="n">£${x.cost.toFixed(2)}</td></tr>`;
  let html = warn ? `<div class="warn">${esc(warn)}</div>` : '';
  html += `<div class="sum"><div class="stat"><span>每日总消耗(估)</span><b>${r0(dailyOut)}</b></div><div class="stat"><span>每日目标摄入</span><b>${r0(dailyOut - num(S.profile.deficit, 400))}</b></div>
    <div class="stat"><span>按采购单实际每日摄入</span><b>${r0(weekIn / 7)}</b></div><div class="stat"><span>实际每日赤字</span><b style="color:${realDef >= num(S.profile.deficit) - 50 ? 'var(--good)' : 'var(--mid)'}">${r0(realDef)}</b></div></div>`;
  html += `<div class="card"><h3>肉类（${meat} 顿）</h3>`;
  if (!pA.length) html += `<p class="muted">在上面「蛋白质」里勾选几种，按比例分配。目前需要可食肉约 ${r0(meatTotal)}g/周（每顿 ${r0(meat ? meatTotal / meat : 0)}g）。</p>`;
  else html += `<div class="scroll"><table><tr><th>商品</th><th class="n">包数</th><th class="n">总重</th><th>怎么吃</th><th class="n">金额</th></tr>${pA.map((x, i) => row(x,
      meals[i].n ? `${meals[i].n} 顿 × ${r0(x.edible / meals[i].n)}g` : '<span class="muted">顿数不够分，减少种类</span>')).join('')}</table></div>
      <p class="muted small">每周蛋白质约 ${r0(protG)}g（肉类），平均每顿有肉餐 ${r0(meat ? protG / meat : 0)}g。带骨的按可食部分算。</p>`;
  html += `</div><div class="card"><h3>蔬菜（每周约 ${r0(vegTotal)}g）</h3>`;
  if (!vA.length) html += `<p class="muted">在「蔬菜」里勾选几种。有肉餐每顿 ${P.vegA}g、素食餐每顿 ${P.vegB}g。</p>`;
  else html += `<div class="scroll"><table><tr><th>商品</th><th class="n">包数</th><th class="n">总重</th><th>每顿约</th><th class="n">金额</th></tr>${vA.map(x => row(x,
      `${r0(x.edible / 14)}g`)).join('')}</table></div><p class="muted small">「每顿约」按 14 顿平均；素食餐多放一些。整包取整后实际 ${r0(vegReal)}g。</p>`;
  const oilMl = oilG / 0.92;
  html += `</div><div class="card"><h3>油</h3><p>做法按「${esc(cook.name)}」估算，本周约用 <b>${r0(oilG)}g（${r0(oilMl)}ml）</b>，平均每顿 ${r0(oilG / 14)}g。</p>`;
  if (selO.length) { const o = ALDI.oil.find(x => x.id === selO[0]); html += `<p>${esc(o.name)} ${o.pack}ml 一瓶约能用 <b>${(o.pack / Math.max(1, oilMl)).toFixed(1)} 周</b>。家里没油时才买。</p>`; }
  else html += '<p class="muted">在「油」里选一种，看一瓶能用几周。</p>';
  const total = [...pA, ...vA].reduce((a, x) => a + x.cost, 0);
  html += `</div><div class="card"><h3>米饭</h3><p>${mains} 顿 × ${P.rice}g 熟饭 ≈ 生米 ${r0(mains * P.rice / 2.3)}g（不计入采购）。</p></div>
    <div class="total">本周肉+菜合计 £${total.toFixed(2)}</div>`;
  out.innerHTML = html;
  $$('#shopResult .pk').forEach(b => b.onclick = () => {
    const id = b.dataset.id, x = [...pA, ...vA].find(z => z.it.id === id);
    S.plan.packs[id] = Math.max(0, x.packs + +b.dataset.d); if (S.plan.packs[id] === x.auto) delete S.plan.packs[id];
    save(); calcPlan();
  });
}

// ---------- 设置 ----------
const SF = [['sSex', 'sex'], ['sAge', 'age'], ['sH', 'height'], ['sW', 'weight'], ['sAct', 'act'], ['sDef', 'deficit']];
function renderSettings() {
  SF.forEach(([id, k]) => { const el = $('#' + id); el.value = S.profile[k]; el.onchange = () => { S.profile[k] = el.tagName === 'SELECT' && k === 'sex' ? el.value : num(el.value); save(); bmrNote(); }; });
  $('#sOil').value = S.oilFactor; $('#sOil').onchange = e => { S.oilFactor = num(e.target.value, 1) || 1; save(); };
  $('#sProv').innerHTML = Object.entries(PROVIDERS).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('');
  $('#sProv').value = S.ai.provider; $('#sBase').value = S.ai.base; $('#sModel').value = S.ai.model; $('#sKey').value = S.ai.key;
  $('#sProv').onchange = e => { const p = PROVIDERS[e.target.value]; S.ai.provider = e.target.value; if (p.base) { S.ai.base = p.base; S.ai.model = p.model; } save(); renderSettings(); };
  $('#sBase').onchange = e => { S.ai.base = e.target.value.trim(); save(); };
  $('#sModel').onchange = e => { S.ai.model = e.target.value.trim(); save(); };
  $('#sKey').onchange = e => { S.ai.key = e.target.value.trim(); save(); };
  bmrNote();
}
function bmrNote() {
  const b = bmr();
  $('#bmrNote').textContent = b ? `基础代谢约 ${r0(b)} kcal（Mifflin-St Jeor 公式，按最近一次体重），日常消耗约 ${r0(b * num(S.profile.act, 1.2))} kcal，另加运动。` : '填好后自动计算基础代谢。体重以后在「今天」页记录，会自动用最新的。';
}
$('#sTest').onclick = async () => {
  const o = $('#sTestOut'); o.textContent = '测试中…';
  try { const r = await askVision('只回复两个字：成功', null); o.textContent = '连接正常，模型回复：' + r.slice(0, 40); }
  catch (e) { o.textContent = e.message; }
};
$('#sExport').onclick = () => {
  const data = structuredClone(S); data.ai.key = '';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = `减脂记录备份-${ymd(new Date())}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('已导出（不含 API Key）');
};
$('#sImport').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (!d.days) throw 0;
    const key = S.ai.key; S = Object.assign(structuredClone(DEFAULT), d); S.ai.key = key; save(); toast('已导入'); go('today');
  } catch { toast('文件格式不对'); }
};

// ---------- 启动 ----------
if (!bmr()) go('set'); else go('today');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

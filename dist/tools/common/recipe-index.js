/**
 * 配方百科的索引与查询（纯逻辑，只依赖 node 内建模块 + path 工具）。
 * 数据由 patches/配方百科/build-recipes.mjs 生成：
 *   <dshHome>/JINGJINGbot/guide/recipes.jsonl.gz  每行一条配方 {t:机器,o:输出,i:输入,s:来源,f:文件}
 *   <dshHome>/JINGJINGbot/guide/items.jsonl.gz    每行一个物品 {i:id,n:中文名,e:英文名,z:有中文,m:命名空间,mat:材料,g:格雷生成}
 */
import * as fs from 'node:fs';
import * as zlib from 'node:zlib';
import { resolveDshPath } from '../../utils/path.js';

const RECIPE_REL = 'JINGJINGbot/guide/recipes.jsonl.gz';
const ITEM_REL = 'JINGJINGbot/guide/items.jsonl.gz';
export const MAX_LINES = 12;

let cache = { key: '', index: null };

export function loadIndex(ctx, config = {}) {
  const dshHome = ctx?.dshHome || process.env.DSH_HOME;
  const recFile = resolveDshPath(dshHome, config?.recipe_file || RECIPE_REL);
  const itemFile = resolveDshPath(dshHome, config?.recipe_item_file || ITEM_REL);
  const st = fs.statSync(recFile);
  const key = `${recFile}|${st.mtimeMs}`;
  if (cache.index && cache.key === key) return cache.index;
  const rows = [];
  for (const line of zlib.gunzipSync(fs.readFileSync(recFile)).toString('utf8').split('\n')) {
    if (!line) continue;
    try { rows.push(JSON.parse(line)); } catch { }
  }
  const items = new Map();
  const matByPath = new Map();   // 材料路径（不带命名空间）-> 中文名，给标签和流体的显示兜底
  const byName = new Map();      // 中文名 -> [物品 id]，用来把「钢粉（任意）」这种标签还原成真实物品
  for (const line of zlib.gunzipSync(fs.readFileSync(itemFile)).toString('utf8').split('\n')) {
    if (!line) continue;
    try {
      const v = JSON.parse(line);
      items.set(v.i, v);
      if (v.mat) {
        const p = v.i.split(':').pop();
        if (p && !matByPath.has(p)) matByPath.set(p, v.n);
      }
      else if (v.n) {
        let arr = byName.get(v.n);
        if (!arr) { arr = []; byName.set(v.n, arr); }
        if (arr.length < 6) arr.push(v.i);
      }
    }
    catch { }
  }
  const byOut = new Map();
  const byIn = new Map();
  const push = (map, id, idx) => {
    let a = map.get(id);
    if (!a) { a = []; map.set(id, a); }
    if (a.length < 2000) a.push(idx);   // 上限调大：钢粉有 517 条，前 400 会把「钢锭→钢粉」这种正经配方截掉
  };
  rows.forEach((r, idx) => {
    for (const o of r.o || []) push(byOut, refId(o), idx);
    for (const x of r.i || []) push(byIn, refId(x), idx);
  });
  cache = { key, index: { rows, items, byOut, byIn, matByPath, byName } };
  return cache.index;
}

function refId(ref) {
  const body = ref[0] === '#' || ref[0] === '$' ? ref.slice(1) : ref;
  const star = body.lastIndexOf('*');
  return star > 0 ? body.slice(0, star) : body;
}

/* ---------------- 展示 ---------------- */
const TAG_KIND = {
  ingots: '锭', plates: '板', dusts: '粉', nuggets: '粒', gears: '齿轮', rods: '杆', wires: '线', blocks: '块',
  ores: '矿石', raw_materials: '原矿', storage_blocks: '块', double_plates: '双重板', small_dusts: '小撮粉',
  tiny_dusts: '极小撮粉', foils: '箔', rings: '环', screws: '螺丝', bolts: '螺栓', springs: '弹簧',
  long_rods: '长杆', pipes: '管', double_ingots: '双重锭', tools: '工具', gems: '宝石',
  small_gears: '小齿轮', hammers: '锤', wrenches: '扳手', saws: '锯', files: '锉刀', screwdrivers: '螺丝刀',
  knives: '刀', shears: '剪刀', swords: '剑', axes: '斧', pickaxes: '镐', shovels: '铲', hoes: '锄',
  wires_fine: '细线', dusts_tiny: '极小撮粉', cables: '线缆', circuit_boards: '电路板', circuits: '电路',
  coals: '煤', charcoals: '木炭', cokes: '焦炭', dyes: '染料', food: '食物',
  hot_ingots: '热锭', hot_plates: '热板', purified_ores: '富集矿石', refined_ores: '精炼矿石',
  impure_dusts: '不纯粉', pure_dusts: '纯净粉', crushed_ores: '粉碎矿石', raw_ores: '原矿',
};
const MAT_ADJ = {
  wooden: '木', wood: '木', stone: '石', iron: '铁', gold: '金', copper: '铜', leather: '皮革', wool: '羊毛',
  glass: '玻璃', coal: '煤', charcoal: '木炭', coke: '焦炭', plastic: '塑料', bakelite: '电木',
};
function tagLabel(index, tagId) {
  const i = tagId.indexOf(':');
  const parts = (i > 0 ? tagId.slice(i + 1) : tagId).split('/');
  const matName = (m) => (m ? (index.matByPath.get(m) || MAT_ADJ[m] || '') : '');
  // a/b/c 形式：找形态段 + 材料段
  for (let k = 0; k < parts.length; k++) {
    const kind = TAG_KIND[parts[k]];
    if (!kind) continue;
    const mat = parts.filter((_, j) => j !== k).join('_');
    const mn = matName(mat);
    return mn ? `${mn}${kind}` : kind;
  }
  // 单段形式：#forge:steel_blocks / #forge:steel_ingots
  const single = parts.join('_');
  for (const [kind, zh] of Object.entries(TAG_KIND)) {
    if (!single.endsWith('_' + kind)) continue;
    const mat = single.slice(0, single.length - kind.length - 1);
    const mn = matName(mat);
    return mn ? `${mn}${zh}` : zh;
  }
  const bare = matName(single);
  if (bare) return bare;
  return parts.join('/');
}

export function makeFormatter(index) {
  const nameOf = (id) => {
    const v = index.items.get(id);
    if (v) return v.n;
    const p = id.split(':').pop();
    const mn = index.matByPath.get(p);
    return mn || id.replace(/^.*:/, '').replace(/[/_]/g, ' ');
  };
  const fmtRef = (ref) => {
    const prefix = ref[0];
    const body = prefix === '#' || prefix === '$' ? ref.slice(1) : ref;
    const star = body.lastIndexOf('*');
    const id = star > 0 ? body.slice(0, star) : body;
    const cnt = star > 0 ? body.slice(star + 1) : '';
    const n = cnt ? `×${cnt}` : '';
    if (prefix === '#') return `${tagLabel(index, id)}（任意）${n}`;
    if (prefix === '$') {
      const v = index.items.get(id);
      const label = v ? v.n : (index.matByPath.get(id.split(':').pop()) || '').replace(/^/, '熔融');
      return (label.length > 18 ? label.slice(0, 18) + '…' : label) + n;
    }
    const label = nameOf(id);
    return (label.length > 18 ? label.slice(0, 18) + '…' : label) + n;
  };
  const fmtRecipe = (r) => {
    const ins = (r.i || []).length
      ? r.i.slice(0, 6).map(fmtRef).join(' + ') + (r.i.length > 6 ? ' + …' : '')
      : '（无输入）';
    const outs = (r.o || []).slice(0, 3).map(fmtRef).join('、');
    return `${ins} → ${outs}  [${r.t}]`;
  };
  return { nameOf, fmtRef, fmtRecipe };
}

/* ---------------- 找物品 ---------------- */
const SYNONYM = { 械: '器', 璧: '壁', 錠: '锭', 銅: '铜', 鐵: '铁', 鋼: '钢' };
export function findItems(index, query) {
  const q0 = query.trim();
  if (!q0) return [];
  const queries = [q0];
  const alt = q0.split('').map((c) => SYNONYM[c] || c).join('');
  if (alt !== q0) queries.push(alt);
  const out = [];
  const add = (v, rank) => {
    if (!v || out.some((x) => x.item.i === v.i)) return;
    out.push({ item: v, rank, data: (index.byOut.get(v.i)?.length || 0) + (index.byIn.get(v.i)?.length || 0) });
  };
  for (const q of queries) {
    const ql = q.toLowerCase();
    const lower = (s) => (s || '').toLowerCase();
    if (q.includes(':')) add(index.items.get(q), 0);
    for (const v of index.items.values()) {
      if (v.n === q) add(v, 1);
      else if (lower(v.e) === ql) add(v, 2);
    }
    if (out.length === 0) {
      for (const v of index.items.values()) {
        if (v.n.startsWith(q)) add(v, 3);
        else if (lower(v.e).startsWith(ql)) add(v, 4);
      }
    }
    if (out.length === 0) {
      for (const v of index.items.values()) {
        if (v.n.includes(q)) add(v, 5);
        else if (ql.length > 2 && lower(v.e).includes(ql)) add(v, 6);
      }
    }
    if (out.length) break;
  }
  if (out.length === 0) {
    // 差一个字的兜底：按两字片段命中数打分（「机械外壳」也能摸到「机器外壳」）
    const q = queries[queries.length - 1];
    const grams = [];
    for (let i = 0; i < q.length - 1; i++) grams.push(q.slice(i, i + 2));
    if (grams.length) {
      const need = Math.max(1, grams.length - 1);
      const scored = [];
      for (const v of index.items.values()) {
        let hit = 0;
        for (const g of grams) {
          if (v.n.includes(g) || v.n.includes(g[1] + g[0])) hit++;   // 「磨石」也能撞上「石磨」
        }
        if (hit >= need) {
          scored.push({ v, hit, data: (index.byOut.get(v.i)?.length || 0) + (index.byIn.get(v.i)?.length || 0) });
        }
      }
      scored.sort((a, b) => b.hit - a.hit || b.data - a.data);
      for (const s of scored.slice(0, 20)) add(s.v, 7);
    }
  }
  out.sort((a, b) => a.rank - b.rank || b.data - a.data);
  return out.slice(0, 3).map((x) => x.item);
}

/* ---------------- 主查询 ---------------- */
// 同一个物品常有几十条等价配方（格雷按等级生成一堆），去重 + 输入少的排前面
// targetId：用来躲开「先把它做成别的再变回来」那种绕圈配方（磁化钢板 → 钢板）
function idOf(ref) {
  return ref.replace(/^[#$]/, '').split('*')[0];
}
// 一个引用（物品 / 标签 / 流体）在玩家眼里叫什么
function refName(index, ref) {
  const isTag = ref[0] === '#';
  const id = idOf(ref);
  return isTag ? tagLabel(index, id) : (index.items.get(id)?.n || '');
}

/* 中文名拆成「材料 + 形态」：钢锭 → {mat:钢, form:锭}；小堆磁化钢粉 → {mat:钢, mod:小堆磁化, form:粉}
   格雷的中文名都是「材料+形态」拼出来的，所以这条对所有物品都成立（TFC/原版按后缀也基本对） */
const FORMS = ['极小撮', '小撮', '小堆', '双重锭', '双重板', '致密板', '小齿轮', '长杆', '细线', '工具头', '螺丝', '螺栓', '弹簧', '齿轮', '杆', '线', '环', '板', '箔', '管', '锭', '粉', '粒', '块', '转子', '透镜', '原矿'];
const MODS = ['热', '磁化', '双重', '致密', '精制', '纯净', '不纯', '精致', '无瑕', '退火', '小型', '大型'];
const PACK_FORM = new Set(['块', '粒', '小堆', '小撮', '极小撮', '原矿']);      // 打包/拆包形态：拿它做锭 = 拆包
const PROD_FORM = new Set(['板', '杆', '长杆', '线', '细线', '环', '螺丝', '螺栓', '弹簧', '齿轮', '小齿轮', '管', '箔', '转子', '透镜', '双重板', '致密板']); // 加工形态：拿它做锭 = 回收
const BASE_FORM = new Set(['锭', '粉', '块', '粒', '小堆', '小撮', '极小撮', '原矿']);   // 基础形态：锭/粉/块这类
// 「拿方块/工具/机壳磨成粉」这类 = 拆解回收，不是「怎么做」
const COMPLEX_INPUT = /方块|覆盖板|覆盖|机壳|机器|外壳|仓|涡轮|组件|警示|工具|镐|斧|剑|铲|锄|桶|箱子|台阶|楼梯|墙|栅栏|压力板|按钮|告示牌|灯|砖|条箱|反应釜|锅炉|机座|面板|高炉|熔炉|焙烧炉|干燥器/;
function parseName(nm) {
  if (!nm) return null;
  let s = String(nm).trim();
  let form = '';
  for (const f of FORMS) {
    if (s.length > f.length && s.endsWith(f)) { form = f; s = s.slice(0, -f.length); break; }
  }
  let mod = '';
  // 修饰词可能在前面（磁化钢锭），也可能紧贴形态（聚乙烯小撮粉）
  for (;;) {
    let hit = false;
    for (const m of MODS) {
      if (s.startsWith(m) && s.length > m.length) { mod += m; s = s.slice(m.length); hit = true; break; }
    }
    if (!hit) break;
  }
  for (;;) {
    let hit = false;
    for (const m of MODS) {
      if (s.endsWith(m) && s.length > m.length) { mod += m; s = s.slice(0, -m.length); hit = true; break; }
    }
    if (!hit) break;
  }
  return { mat: s, form, mod };
}

// 格雷材料链（锭/粉/板/齿轮…都是「材料+形态」拼的名字）：这套 id 里正反向都有配方，不能当绕圈
function isGtMaterial(p) {
  return !!p && !!p.mat && !!p.form;
}

function rankRecipes(index, idxs, targetId, targetName) {
  const seen = new Set();
  const out = [];
  const tParsed = parseName(targetName);  for (const idx of idxs) {
    const r = index.rows[idx];
    if (!r) continue;
    const key = r.t + '|' + (r.i || []).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    let penalty = 0;
    if (r.rc) penalty += 100;   // 回收/拆解类配方（编程电路 + 氧气那种），不算「怎么做」的答案
    // ① 绕圈配方：只在「不是格雷材料链」时生效。
    //    格雷里 锭→粉、粉→锭 两个方向都是正经配方，按图找环会误伤一大片，所以格雷物品跳过这条
    let cycle = false;
    if (tParsed && !isGtMaterial(tParsed)) {
      for (const ref of r.i || []) {
        const inName = refName(index, ref);
        const candIds = [idOf(ref)];
        if (ref[0] === '#' && inName) {
          for (const id of index.byName.get(inName) || []) candIds.push(id);
        }
        for (const cid of candIds) {
          for (const via of index.byOut.get(cid) || []) {
            const rr = index.rows[via];
            if (rr.rc) continue;
            for (const x of rr.i || []) {
              if (idOf(x) === targetId || (targetName && inName && refName(index, x) === targetName)) { cycle = true; break; }
            }
            if (cycle) break;
          }
          if (cycle) break;
        }
        if (cycle) break;
      }
    }
    if (cycle) penalty += 100;
    // ② 名字里带着目标名（磁化钢板 → 钢板 / 钢锭（任意）→ 钢锭），是变体不是主配方
    if (targetName) {
      for (const ref of r.i || []) {
        const nm = refName(index, ref);
        if (!nm) continue;
        if (nm !== targetName && nm.includes(targetName)) { penalty += 10; break; }
        // 「磁化钢锭 → 钢板」「小堆钢粉 → 钢锭」：材料字被挤到中间，说明是加工过的变体
        const head = targetName[0];
        if (/[\u3400-\u9fff]/.test(head) && nm.includes(head) && !nm.startsWith(head) && nm !== targetName) { penalty += 5; break; }
      }
    }
    // ③ 同材料不同形态：拆包（粒/块→锭）和回收（板/齿轮→锭）都不算「怎么做」，加工过的变体也往后放
    if (tParsed) {
      for (const ref of r.i || []) {
        const nmIn = refName(index, ref);
        if (tParsed.form && nmIn && COMPLEX_INPUT.test(nmIn)) { penalty += 50; break; }   // 拿方块/工具磨出材料 = 回收
        const p = parseName(nmIn);
        if (!p) continue;
        if (tParsed.form && !p.form && nmIn && nmIn.length > 1) { penalty += 30; break; }   // 输入根本不是材料形态（刷子/马铠/阵列）
        const packish = PACK_FORM.has(p.form) || /小撮|小堆|极小撮/.test(p.mod);
        const prodish = PROD_FORM.has(p.form) || /双重|致密/.test(p.mod);
        if (BASE_FORM.has(tParsed.form) && (packish || prodish)) { penalty += 40; break; }   // 拿加工品回炉 = 回收
        if (p.mod) penalty += 20;                                                            // 加工过的变体
        if (p.mat && p.mat === tParsed.mat) {
          if (packish && !PACK_FORM.has(tParsed.form)) penalty += 30;                        // 拆包（粒/块 → 锭）
          else if (prodish && !PROD_FORM.has(tParsed.form)) penalty += 15;
        }
        break;
      }
    }
    out.push({ idx, score: (r.i || []).length + penalty });
  }
  out.sort((a, b) => a.score - b.score);
  return out.map((x) => x.idx);
}

export function queryRecipes(index, query, opts = {}) {
  const mode = opts.mode === 'in' ? 'in' : 'out';
  const limit = Math.max(1, Math.min(8, Number(opts.limit) || 4));
  const { fmtRecipe, nameOf } = makeFormatter(index);
  const cands = findItems(index, query);
  if (cands.length === 0) {
    return { ok: true, found: false, query, hits: [], text: `包里没查到「${query}」这个物品` };
  }
  const lines = [];
  const hits = [];
  for (const c of cands) {
    if (lines.length >= MAX_LINES) break;
    if (c.mat) {
      const ns = c.m;
      const base = c.i.split(':').pop();
      const forms = [];
      for (const v of index.items.values()) {
        if (v.mat || v.m !== ns) continue;
        const p = v.i.split(':').pop();
        if (p === base || p.startsWith(base + '_') || p.endsWith('_' + base)) forms.push(v.n);
        if (forms.length >= 10) break;
      }
      lines.push(`【材料】${c.n}（${ns}:${base}）` + (forms.length ? `\n  形态：${forms.join('、')}` : ''));
      hits.push({ item: c.i, name: c.n, kind: 'material', forms: forms.slice(0, 10) });
      continue;
    }
    const outsRaw = index.byOut.get(c.i) || [];
    const insRaw = index.byIn.get(c.i) || [];
    const outs = rankRecipes(index, outsRaw, c.i);
    const ins = rankRecipes(index, insRaw, c.i);
    const showOut = mode === 'out' ? outs.slice(0, limit) : [];
    const showIn = mode === 'in' ? ins.slice(0, limit) : ins.slice(0, 2);
    const head = `${c.n}（${c.i}）` + (outs.length || ins.length ? ` 做法 ${outs.length} / 用途 ${ins.length}` : '');
    const body = [];
    if (outs.length === 0) {
      body.push(c.g ? '  · 格雷物品：包里没有它的配方数据（格雷机器在运行时生成配方，没有文件）' : '  · 包里没有它的配方数据');
    }
    for (const idx of showOut) body.push('  · ' + fmtRecipe(index.rows[idx]));
    if (restTypes.size && mode === 'out') {
      const names = [...restTypes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, cc]) => `${t}${cc > 1 ? '×' + cc : ''}`);
      body.push(`  · 还有：${names.join('、')}`);
    }
    for (const idx of showIn) {
      if (lines.length + body.length >= MAX_LINES) break;
      const r = index.rows[idx];
      body.push(`  · 用于[${r.t}] → ${(r.o || []).slice(0, 3).map((x) => nameOf(refId(x))).join('、')}`);
    }
    lines.push(head + (body.length ? '\n' + body.join('\n') : ''));
    hits.push({ item: c.i, name: c.n, recipes: outs.length, uses: ins.length });
  }
  return { ok: true, found: true, query, hits, text: lines.join('\n') };
}

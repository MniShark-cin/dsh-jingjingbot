/**
 * dsh-napcat-bridge: 配方百科 (recipe_search)
 *
 * 只读离线语料：整合包客户端文件拆出来的配方表 + 物品名。
 * 数据位置：<dshHome>/JINGJINGbot/guide/recipes.jsonl.gz、items.jsonl.gz
 * 构建脚本：patches/配方百科/build-recipes.mjs（包更新要重跑）
 * 查不到就返回「没查到」，由她按红线说查不到，不许编。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { toLosslessJson } from '../utils/lossless-json.js';
import { loadIndex, queryRecipes } from './common/recipe-index.js';

export function createRecipeSearchTool(getConfig) {
  return defineTool({
    name: 'recipe_search',
    description:
      '查整合包里的合成表/配方（离线语料，十万多条：工作台、铁砧、浇铸、组装机、卷板机、切割机、研磨机、搅拌机、化学反应釜等）。' +
      '问「XX 怎么做」「XX 用什么做」「XX 能干嘛」先查它：给的是真实的输入→输出和用的机器。' +
      '写了「没有它的配方数据」就是包里查不到，别编，可改用 guide_search 查任务书。' +
      '物品名用中文、写全；一次查一样。',
    parameters: {
      query: {
        type: 'string',
        description: '物品中文名（如「青铜锭」「钢板」「磨石」），也可以用 id（如 tfc:metal/ingot/bronze）。',
        required: true,
      },
      mode: {
        type: 'string',
        description: 'out=它怎么做出来的（默认）；in=它能用来做什么。',
      },
      limit: {
        type: 'number',
        description: '每种列几条，默认 4，最多 8。',
      },
    },
    output: {
      schema: { type: 'json' },
      render: (_args, value) => {
        const v = value;
        if (!v?.ok) return [{ type: 'text', text: '配方库没装' }];
        if (!v.found) return [{ type: 'text', text: v.text || '包里没查到' }];
        return [{ type: 'text', text: v.text }];
      },
    },
    execute: async (args) => {
      const ctx = getGlobalToolContext();
      const config = typeof getConfig === 'function' ? getConfig() : {};
      const query = String(args?.query ?? '').trim();
      if (!query) return toLosslessJson({ ok: false, error: '没给查什么' });
      let index;
      try {
        index = loadIndex(ctx, config);
      }
      catch {
        return toLosslessJson({ ok: false, error: '配方库没装' });
      }
      const res = queryRecipes(index, query, { mode: args?.mode, limit: args?.limit });
      return toLosslessJson(res);
    },
  });
}

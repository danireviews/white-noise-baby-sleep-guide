// Pure zero-dependency matcher & affiliate URL helpers shared between Node SSG build, unit tests, and browser DOM hydration.

export function sanitizeTag(raw) {
  const trimmed = String(raw || '').trim();
  return /^[a-zA-Z0-9_-]{1,64}$/.test(trimmed) ? trimmed : '';
}

export function buildAmazonUrl(query, tag = '') {
  const params = new URLSearchParams({ k: String(query || '').trim() });
  const cleanTag = sanitizeTag(tag);
  if (cleanTag) {
    params.set('tag', cleanTag);
  }
  return `https://www.amazon.com/s?${params.toString()}`;
}

export function formatTemplate(str, vars) {
  return String(str || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

export function evaluateProduct(product, state, rules = []) {
  const metrics = product.metrics || {};
  let score = Number(product.baseScore ?? 84);
  let disqualified = false;
  const checks = [];

  for (const rule of rules) {
    const inputVal = state[rule.control];
    const prodVal = metrics[rule.metric];

    if (rule.type === 'maxMetric') {
      const limit = Number(inputVal);
      const actual = Number(prodVal);
      const margin = Number(rule.warnMargin ?? 0);
      if (actual > limit) {
        if (rule.hard !== false) disqualified = true;
        score -= Number(rule.penalty ?? 32);
        checks.push({
          status: rule.hard !== false ? 'bad' : 'warn',
          text: formatTemplate(rule.failMsg, { actual, limit, diff: +(actual - limit).toFixed(2) })
        });
      } else if (margin > 0 && limit - actual < margin) {
        score -= Number(rule.warnPenalty ?? 6);
        checks.push({
          status: 'warn',
          text: formatTemplate(rule.warnMsg || rule.passMsg, { actual, limit, diff: +(limit - actual).toFixed(2) })
        });
      } else {
        score += Number(rule.bonus ?? 8);
        if (rule.passMsg) {
          checks.push({
            status: 'ok',
            text: formatTemplate(rule.passMsg, { actual, limit, diff: +(limit - actual).toFixed(2) })
          });
        }
      }
    } else if (rule.type === 'minMetric') {
      const target = Number(inputVal);
      const actual = Number(prodVal);
      if (actual < target) {
        if (rule.hard !== false) disqualified = true;
        score -= Number(rule.penalty ?? 28);
        checks.push({
          status: rule.hard !== false ? 'bad' : 'warn',
          text: formatTemplate(rule.failMsg, { actual, target, diff: +(target - actual).toFixed(2) })
        });
      } else {
        score += Number(rule.bonus ?? 8);
        if (rule.passMsg) {
          checks.push({
            status: 'ok',
            text: formatTemplate(rule.passMsg, { actual, target, diff: +(actual - target).toFixed(2) })
          });
        }
      }
    } else if (rule.type === 'requireBool') {
      if (Boolean(inputVal)) {
        if (Boolean(prodVal)) {
          score += Number(rule.bonus ?? 12);
          if (rule.passMsg) checks.push({ status: 'ok', text: rule.passMsg });
        } else {
          if (rule.hard !== false) disqualified = true;
          score -= Number(rule.penalty ?? 30);
          checks.push({ status: rule.hard !== false ? 'bad' : 'warn', text: rule.failMsg });
        }
      }
    } else if (rule.type === 'preferMatch') {
      if (rule.when === undefined || inputVal === rule.when) {
        const expected = rule.expected;
        const matched = Array.isArray(expected) ? expected.includes(prodVal) : prodVal === expected;
        if (matched) {
          score += Number(rule.bonus ?? 12);
          if (rule.passMsg) checks.push({ status: 'ok', text: rule.passMsg });
        } else if (rule.failMsg) {
          if (rule.hard === true) disqualified = true;
          score -= Number(rule.penalty ?? 14);
          checks.push({ status: rule.hard === true ? 'bad' : 'warn', text: rule.failMsg });
        }
      }
    }
  }

  const clampedScore = Math.max(5, Math.min(99, Math.round(score)));
  const status = disqualified ? 'bad' : checks.some((c) => c.status === 'warn') ? 'warn' : 'ok';

  return {
    score: clampedScore,
    disqualified,
    status,
    checks: checks.slice(0, 3)
  };
}

export function getDefaultState(matcher) {
  const state = {};
  for (const ctrl of matcher?.controls || []) {
    state[ctrl.id] = ctrl.default;
  }
  return state;
}

export function rankProducts(config, state) {
  const rules = config.matcher?.rules || [];
  return config.products
    .map((product, originalIndex) => ({
      product,
      originalIndex,
      eval: evaluateProduct(product, state, rules)
    }))
    .sort((a, b) => {
      if (a.eval.disqualified !== b.eval.disqualified) {
        return a.eval.disqualified ? 1 : -1;
      }
      if (b.eval.score !== a.eval.score) {
        return b.eval.score - a.eval.score;
      }
      return a.originalIndex - b.originalIndex;
    });
}

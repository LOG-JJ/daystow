// Run npx playwright-core install chromium webkit once, then npm test.
// All requests are served from dist/ in fresh contexts, without touching user storage.
const pw = require('playwright-core'),
  path = require('node:path'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../dist');
const base = 'https://daystow.test/',
  key = 'daystow_pwa_state_v2';
const iso = (d) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(
    '-'
  );
process.env.TZ = 'Asia/Seoul';
const today = new Date(),
  date = (offset) => iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset));
const p = {
  id: 'original',
  category: '식료품',
  name: '쌀',
  price: 19000,
  qty: 1,
  cycleDays: 30,
  store: '쿠팡',
  icon: 'rice',
  date: date(0)
};
function seed(purchases = [], shopping = []) {
  return { darkMode: false, purchases, shopping, pastMonths: [] };
}
const get = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const q = (page, sel) => page.locator(sel).first().textContent();
const fire = async (page, sel) => {
  await page
    .locator(sel)
    .first()
    .evaluate((el) => {
      if (el.disabled) throw Error('disabled');
      el.click();
    });
  await page.waitForTimeout(50);
};
async function checkDisabled(page, name) {
  const button = page.getByRole('button', { name, exact: true });
  assert.equal(await button.isDisabled(), true);
  await button.evaluate((el) => el.click());
}
const tab = (page, t) => fire(page, '#dock-tab-' + t);
const label = (page, t) => fire(page, '[aria-label="' + t + '"]');
const btn = async (page, t) => {
  await page
    .getByRole('button', { name: t, exact: true })
    .first()
    .evaluate((el) => el.click());
  await page.waitForTimeout(50);
};
async function submit(page) {
  await fire(page, '[role=dialog] button[type=submit]');
  await page.locator('#ds-name').waitFor({ state: 'detached' });
  await page.waitForTimeout(70);
}
async function purchase(page, n = 1) {
  await btn(page, '생필품 구매 기록하기');
  await btn(page, '쌀 20kg');
  if (n === 2) await label(page, '수량 늘리기');
  await submit(page);
  return [await q(page, 'h2.tds-t3'), await q(page, 'h2.tds-t3 + p')];
}
const theme = async (page) => {
  await label(page, '설정 열기');
  await fire(page, '[role=dialog] .tds-list-row');
};
async function ready(page) {
  await page.locator('main section').first().waitFor({ state: 'attached' });
  await page.waitForTimeout(170);
}
async function run(engine) {
  const b = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium'
      ? { channel: process.env.TEST_CHROMIUM_CHANNEL || undefined, args: ['--enable-unsafe-swiftshader'] }
      : { executablePath: process.env.TEST_WEBKIT })
  });
  const log = (...a) => console.log(engine, ...a);
  log(b.version(), iso(today));
  async function test(id, orig, fn, webgl = false) {
    if (process.argv[2] && !id.startsWith(process.argv[2])) return;
    const errors = [];
    const ctx = await b.newContext({
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
      timezoneId: 'Asia/Seoul'
    });
    ctx.setDefaultTimeout(4500);
    await ctx.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://daystow.test') return route.abort();
      if (url.pathname === '/init') return route.fulfill({ contentType: 'text/html', body: '<html></html>' });
      const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
      if (!fs.existsSync(file)) return route.abort();
      if (webgl && url.pathname.includes('html2canvas-pro') && !url.search) {
        return route.fulfill({
          contentType: 'text/javascript',
          body:
            'import real from "' +
            url.pathname +
            '?real"; export default async function(el,opts){ const source=document.querySelector("[role=tab][aria-selected=true]").id; window.calls.push(source); if(window.fail){throw new Error("simulated tile failure")} const c=await real(el,opts); c.dataset.srcTab=source; return c }'
        });
      }
      return route.fulfill({ path: file });
    });
    async function open(seedData) {
      const a = await ctx.newPage();
      a.on('pageerror', (err) => errors.push(err.message));
      if (webgl)
        await a.addInitScript(() => {
          window.calls = [];
          window.tiles = [];
          window.frames = 0;
          const draw = CanvasRenderingContext2D.prototype.drawImage;
          CanvasRenderingContext2D.prototype.drawImage = function (...args) {
            if (args[0]?.dataset?.srcTab) {
              this.canvas.dataset.tile = args[0].dataset.srcTab;
            }
            return draw.apply(this, args);
          };
          const upload = WebGL2RenderingContext.prototype.texImage2D;
          WebGL2RenderingContext.prototype.texImage2D = function (...args) {
            if (args.at(-1)?.dataset?.tile) window.tiles.push(args.at(-1).dataset.tile);
            return upload.apply(this, args);
          };
          const render = WebGL2RenderingContext.prototype.drawArrays;
          WebGL2RenderingContext.prototype.drawArrays = function (...args) {
            window.frames++;
            return render.apply(this, args);
          };
        });
      if (seedData !== undefined) {
        await a.goto(base + 'init');
        await a.evaluate(
          ([k, data]) => localStorage.setItem(k, data),
          [key, typeof seedData === 'string' ? seedData : JSON.stringify(seedData)]
        );
      }
      await a.goto(base);
      await ready(a);
      return a;
    }
    try {
      await fn(await open(orig), open);
      assert.deepEqual(errors, []);
      log(id, 'OK');
    } catch (e) {
      process.exitCode = 1;
      log(id, 'CHECK', e.stack);
    } finally {
      await ctx.close();
    }
  }
  try {
    await test('01A normal save', undefined, async (a) => {
      let msg = await purchase(a);
      await a.reload();
      await ready(a);
      const stored = await get(a);
      log('01A', msg, stored.purchases.length);
      assert.equal(stored.purchases[0].price, 59900);
    });
    await test('01B real quota', seed([p]), async (a) => {
      const quota = await a.evaluate(() => {
        const chunk = 'x'.repeat(1024 * 1024);
        let i = 0,
          err;
        for (let size = chunk.length; size > 0; size = Math.floor(size / 2)) {
          while (i < 100) {
            try {
              localStorage.setItem('f' + i, chunk.slice(0, size));
              i++;
            } catch (e) {
              err = e.name;
              break;
            }
          }
        }
        return { err, i };
      });
      assert.equal(quota.err, 'QuotaExceededError');
      await btn(a, '생필품 구매 기록하기');
      await btn(a, '쌀 20kg');
      await fire(a, '[role=dialog] button[type=submit]');
      assert.match(await q(a, '[role=alert]'), /공간이 부족/);
      assert.equal(await a.locator('#ds-name').inputValue(), '쌀 20kg');
      assert.equal(await a.locator('h2.tds-t3').count(), 0);
      assert.equal((await get(a)).purchases.length, 1);
      assert.equal(await a.locator('main section:last-child button.tds-list-row').count(), 1);
      await a.evaluate(() => localStorage.removeItem('f0'));
      await submit(a);
      await a.reload();
      await ready(a);
      assert.deepEqual(
        (await get(a)).purchases.map((p) => p.price),
        [59900, 19000]
      );
    });
    await test('01C blocked memo write', seed(), async (a) => {
      await tab(a, 'shopping');
      await a.locator('main input').evaluate((el) => {
        Storage.prototype.setItem = () => {
          throw new DOMException('blocked', 'SecurityError');
        };
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '장갑');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await fire(a, 'main button[type=submit]');
      assert.match(await q(a, '[role=alert]'), /저장하지 못했어요/);
      assert.equal(await a.locator('main input').inputValue(), '장갑');
      assert.deepEqual((await get(a)).shopping, []);
    });
    await test('02A stale page', seed(), async (a, open) => {
      const other = await open();
      await other.evaluate(() => {
        window.changes = 0;
        window.addEventListener('storage', () => window.changes++);
      });
      await purchase(a);
      await other.waitForFunction(() => window.changes > 0);
      const before = (await get(other)).purchases.length;
      await theme(other);
      await a.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).darkMode, key);
      const after = (await get(a)).purchases.length;
      await a.reload();
      await ready(a);
      const reload = (await get(a)).purchases.length;
      log('02A', { before, after, reload });
      assert.deepEqual([before, after, reload], [1, 1, 1]);
    });
    await test('02B fresh page', seed(), async (a, open) => {
      await purchase(a);
      const other = await open();
      await theme(other);
      const n = (await get(a)).purchases.length;
      log('02B', n);
      assert.equal(n, 1);
    });
    await test('02C concurrent writes', seed(), async (a, open) => {
      const other = await open();
      await Promise.all([purchase(a), purchase(other)]);
      await a.reload();
      await ready(a);
      const st = await get(a);
      assert.equal(new Set(st.purchases.map((p) => p.id)).size, 2);
      await other.waitForFunction(
        () => document.querySelectorAll('main section:last-child button.tds-list-row').length === 2
      );
    });
    await test('02D conflicting edits', seed([p]), async (a, open) => {
      const other = await open();
      await tab(a, 'pantry');
      await fire(a, 'main .tds-list-row button');
      await btn(a, '내용 수정');
      await tab(other, 'pantry');
      await label(other, '쌀 수량 늘리기');
      await fire(a, '[role=dialog] button[type=submit]');
      assert.match(await q(a, '[role=alert]'), /변경/);
      assert.equal((await get(a)).purchases[0].qty, 2);
    });
    await test('03A valid', seed([p]), async (a) => assert.deepEqual(await get(a), seed([p])));
    await test('03B truncated', JSON.stringify(seed([p])).slice(0, -1), async (a) => {
      const raw = JSON.stringify(seed([p])).slice(0, -1);
      assert.match(await q(a, '[role=alert]'), /원본/);
      const download = a.waitForEvent('download');
      await btn(a, '원본 파일 내려받기');
      assert.equal(fs.readFileSync(await (await download).path(), 'utf8'), raw);
      await a.reload();
      await ready(a);
      assert.equal(await a.evaluate((k) => localStorage.getItem(k), key), raw);
      await a.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify(d)), [key, seed([p])]);
      await btn(a, '다시 읽기');
      await ready(a);
      assert.equal(await a.locator('main .tds-list-row').count(), 1);
    });
    await test('03C malformed record', seed([{ ...p, qty: null }]), async (a) => {
      assert.match(await q(a, '[role=alert]'), /원본/);
      assert.equal((await get(a)).purchases[0].qty, null);
    });
    await test('03D safe migration', undefined, async (a) => {
      const v1 = 'daystow_pwa_state_v1';
      const raw = JSON.stringify(seed([p, { ...p, id: 'seed-1' }]));
      await a.evaluate(([k, data]) => localStorage.setItem(k, data), [v1, raw]);
      await a.reload();
      await ready(a);
      assert.equal(await a.evaluate((k) => localStorage.getItem(k), v1), raw);
      assert.equal(await get(a), null);
      await theme(a);
      assert.deepEqual((await get(a)).purchases, [p]);
      assert.equal(await a.evaluate((k) => localStorage.getItem(k), v1), null);
    });

    const expired = { ...p, date: date(-31) };
    const deplete = async (a) => {
      await tab(a, 'pantry');
      await label(a, '쌀 수량 줄이기');
      assert.equal((await get(a)).shopping.length, 1);
    };
    const urgent = async (a) =>
      a.locator('main section').filter({ hasText: '곧 다 떨어져요' }).locator('.tds-list-row').count();
    for (const route of ['home', 'detail', 'shopping']) {
      await test('04 ' + route, seed([expired]), async (a) => {
        await deplete(a);
        if (route === 'shopping') {
          await tab(a, 'shopping');
          await fire(a, 'main .tds-list-row button');
          await btn(a, '기록하기');
          await a.locator('#ds-price').evaluate((el) => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '19000');
            el.dispatchEvent(new Event('input', { bubbles: true }));
          });
        } else {
          if (route === 'home') await tab(a, 'home');
          else await fire(a, 'main .tds-list-row button');
          await btn(a, '다시 샀어요');
        }
        await submit(a);
        await a.reload();
        await ready(a);
        const st = await get(a);
        const result = [st.purchases.length, st.shopping.length, await urgent(a)];
        await tab(a, 'pantry');
        result.push(await a.locator('main .tds-list-row').count());
        log(
          '04',
          route,
          result,
          st.purchases.map((p) => p.qty)
        );
        assert.deepEqual(result, [2, 0, 0, 1]);
      });
    }
    const manual = {
      id: 'manual',
      name: p.name,
      category: p.category,
      icon: p.icon,
      hint: '직접 적었어요',
      done: false
    };
    await test(
      '04 preserve independent records',
      seed([expired, { ...p, id: 'other' }], [manual]),
      async (a) => {
        await btn(a, '다시 샀어요');
        await submit(a);
        await a.reload();
        await ready(a);
        const st = await get(a);
        assert.equal(st.purchases[0].replacesId, expired.id);
        assert.equal(st.purchases.length, 3);
        assert.deepEqual(st.shopping, [manual]);
        await tab(a, 'pantry');
        assert.equal(await a.locator('main .tds-list-row').count(), 2);
        await tab(a, 'spending');
        assert.equal(await q(a, 'main section:first-child .tds-t2'), '38,000원');
      }
    );
    await test('05A zero + restore', seed([p]), async (a) => {
      await deplete(a);
      let d = await q(a, 'main .tds-list-row .tds-caption');
      await fire(a, 'main .tds-list-row button');
      const info = await q(a, '[role=dialog]');
      log('05A', d, info);
      assert.match(info, /0개/);
      assert.match(d, /소진 완료/);
      assert.match(info, /소진 완료/);
      await label(a, '닫기');
      await label(a, '쌀 수량 늘리기');
      assert.equal((await get(a)).shopping.length, 0);
    });
    await test('05B two', seed(), async (a) => {
      const msg = await purchase(a, 2);
      await tab(a, 'pantry');
      const left = await q(a, 'main .tds-list-row .tds-caption');
      log('05B', msg[1], left);
      assert.match(msg[1], /120일/);
      assert.match(left, /120일/);
    });
    await test('05C elapsed', seed([{ ...p, date: date(-30), qty: 2 }]), async (a) => {
      await tab(a, 'pantry');
      const d1 = await q(a, 'main .tds-list-row .tds-caption');
      await label(a, '쌀 수량 줄이기');
      const d2 = await q(a, 'main .tds-list-row .tds-caption');
      log('05C', d1, d2, (await get(a)).purchases[0].qty);
      assert.deepEqual([d1, d2], ['30일 남음', '30일 남음']);
    });
    for (const dec of [false, true]) {
      await test('06 edit minus=' + dec, seed([p]), async (a) => {
        await deplete(a);
        await fire(a, 'main .tds-list-row button');
        await btn(a, '내용 수정');
        const prev = await q(a, '[role=dialog] .tds-pop');
        if (dec) await checkDisabled(a, '수량 줄이기');
        const next = await q(a, '[role=dialog] .tds-pop');
        await submit(a);
        await a.reload();
        await ready(a);
        const st = await get(a);
        log('06', dec, prev, next, st.purchases[0].qty, st.shopping.length);
        assert.deepEqual([prev, next, st.purchases[0].qty, st.shopping.length], ['0', '0', 0, 1]);
      });
    }
    await test(
      '07 empty month vs nonempty',
      seed([
        p,
        {
          ...p,
          id: 'old',
          name: '수세미',
          category: '주방',
          price: 1000,
          date: iso(new Date(today.getFullYear(), today.getMonth() - 2, 1))
        }
      ]),
      async (a) => {
        await tab(a, 'spending');
        await btn(a, '월별 분석');
        const measure = async () => [
          await q(a, 'main section:first-child .tds-t2'),
          await q(a, 'main section:last-child')
        ];
        const now = await measure();
        await label(a, '이전 달');
        const empty = await measure();
        await label(a, '이전 달');
        const old = await measure();
        log('07', now, empty, old);
        assert.equal(now[0], '19,000원');
        assert.doesNotMatch(now[1], /주방/);
        assert.equal(empty[0], '0원');
        assert.match(empty[1], /구매 기록이 없어요/);
        assert.doesNotMatch(empty[1], /식료품|주방|[0-9]원/);
        assert.doesNotMatch(old[1], /식료품/);
      }
    );
    await test('08 pending vs done', seed([p]), async (a) => {
      await deplete(a);
      await checkDisabled(a, '쌀 수량 줄이기');
      const pending = (await get(a)).shopping.length;
      await tab(a, 'shopping');
      await fire(a, 'main .tds-list-row button');
      await tab(a, 'pantry');
      await checkDisabled(a, '쌀 수량 줄이기');
      await a.reload();
      await ready(a);
      const items = (await get(a)).shopping.map((s) => [s.depletedPurchaseId, s.done]);
      log('08', pending, items);
      assert.equal(pending, 1);
      assert.deepEqual(items, [['original', true]]);
    });

    await test('08 deplete via edit then restore', seed([p]), async (a) => {
      await tab(a, 'pantry');
      await fire(a, 'main .tds-list-row button');
      await btn(a, '내용 수정');
      await label(a, '수량 줄이기');
      await submit(a);
      assert.equal((await get(a)).shopping[0].depletedPurchaseId, p.id);
      await fire(a, 'main .tds-list-row button');
      await btn(a, '내용 수정');
      await label(a, '수량 늘리기');
      await submit(a);
      assert.equal((await get(a)).shopping.length, 0);
    });
    await test(
      '09 dock capture',
      seed([p]),
      async (a) => {
        const state = () =>
          a.evaluate(() => ({
            calls,
            tiles,
            frames,
            current: document.querySelector('[role=tab][aria-selected=true]').id,
            renderer: document.querySelector('.tds-dock-wrap').dataset.renderer
          }));
        await a.waitForFunction(() => tiles.at(-1) === 'dock-tab-home');
        let start = await state();
        log('09 start', start);
        assert.equal(start.renderer, 'webgl2');
        assert.equal(start.tiles.at(-1), 'dock-tab-home');
        await tab(a, 'pantry');
        await a.waitForFunction(() => tiles.at(-1) === 'dock-tab-pantry');
        await a.waitForTimeout(700);
        const good = await state();
        log('09 normal', good);
        await a.evaluate(() => (window.fail = true));
        await tab(a, 'shopping');
        await a.waitForFunction(() => calls.at(-1) === 'dock-tab-shopping');
        const bad = await state();
        assert.equal(bad.current, 'dock-tab-shopping');
        assert.equal(bad.renderer, undefined);
        assert.equal(
          await a.locator('.tds-dock-canvas').evaluate((el) => getComputedStyle(el).visibility),
          'hidden'
        );
        await a.evaluate(() => (window.fail = false));
        await a.waitForFunction(() => tiles.at(-1) === 'dock-tab-shopping');
        const recovery = await state();
        assert.equal(recovery.renderer, 'webgl2');
        assert.ok(recovery.frames > good.frames);
        await a.evaluate(() => (window.fail = true));
        await tab(a, 'pantry');
        await a.waitForTimeout(2200);
        const failed = await state();
        assert.equal(failed.renderer, undefined);
        assert.equal(
          failed.calls.filter((t) => t === 'dock-tab-pantry').length -
            recovery.calls.filter((t) => t === 'dock-tab-pantry').length,
          3
        );
        await a.evaluate(() => {
          window.fail = false;
          document.querySelector('main').setAttribute('data-check', '1');
        });
        await a.waitForFunction(() => tiles.at(-1) === 'dock-tab-pantry');
        assert.equal((await state()).renderer, 'webgl2');
      },
      true
    );
  } finally {
    await b.close();
  }
}
Promise.all(['chromium', 'webkit'].map(run)).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

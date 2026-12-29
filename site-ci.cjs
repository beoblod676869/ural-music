/* RC3: no AI or external audio downloads. Run on a GitHub-hosted runner. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const root = __dirname;
const input = path.join(root, 'index.html');
const out = path.join(root, '.ci-output');
const site = path.join(out, 'pages');
const offline = path.join(out, 'offline');
const prefix = 'https://global.s3.cloud.ru/ural-music-vkr/';
const expected = [
  'frolov/01.mp3','frolov/02.mp3','frolov/03.mp3',
  'trambitsky/01.mp3','trambitsky/02.mp3',
  'shchelokov/01.mp3','shchelokov/02.mp3','shchelokov/03.mp3',
  'gibalin/01.mp3','gibalin/02.mp3','gibalin/03.mp3',
  'puzey/01.mp3','puzey/02.mp3','puzey/03.mp3',
];
function stage() {
  const html = fs.readFileSync(input, 'utf8');
  assert.match(html, /<title>Музыка уральских композиторов<\/title>/);
  assert.match(html, /<main\b/i);
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [i, match] of scripts.entries()) new vm.Script(match[1], {filename:'inline-'+i+'.js'});
  const allowed = ['index.html','style.css','data.js','questions.js','quiz.js','app.js',
    'chlopkov.jpg','frolov.jpg','gibalin.jpg','kobekin.jpg','nimensky.webp','pusey.jpg',
    'rodygin.jpg','shchelokov.jpg','trambitski.jpg','ural.webp','viktorova1.jpg'];
  const files = allowed.filter(name=>fs.existsSync(path.join(root,name)));
  for (const name of files.filter(n=>n.endsWith('.js'))) {
    new vm.Script(fs.readFileSync(path.join(root,name),'utf8'),{filename:name});
  }
  for (const match of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"'?#]+)[^"']*["']/gi)) {
    const name=match[1];
    if (!/^https?:/.test(name)) assert(files.includes(name), 'Missing or unapproved HTML asset '+name);
  }
  const sources = files.filter(n=>n.endsWith('.js')||n==='index.html').map(n=>fs.readFileSync(path.join(root,n),'utf8'));
  const allText = sources.join('\n');
  const remote = [...new Set([...allText.matchAll(/https:\/\/global\.s3\.cloud\.ru\/ural-music-vkr\/([a-z0-9_-]+\/[a-z0-9_-]+\.mp3)(?=["'])/gi)].map(m=>m[1]))].sort();
  assert.deepEqual(remote, [...expected].sort(), 'Audio manifest changed. Review mappings deliberately.');
  fs.rmSync(out, {recursive:true, force:true});
  fs.mkdirSync(site,{recursive:true});
  fs.mkdirSync(offline,{recursive:true});
  for (const name of files) {
    fs.copyFileSync(path.join(root,name),path.join(site,name));
    if (name==='index.html'||name.endsWith('.js')) {
      const local = fs.readFileSync(path.join(root,name),'utf8').split(prefix).join('audio/');
      assert(!local.includes(prefix));
      fs.writeFileSync(path.join(offline,name),local);
    } else fs.copyFileSync(path.join(root,name),path.join(offline,name));
  }
  fs.writeFileSync(path.join(site,'.nojekyll'), '');
  const missing = expected.filter(rel => {
    const f = path.join(root,'audio',rel);
    return !fs.existsSync(f) || !fs.statSync(f).isFile() || !fs.statSync(f).size;
  });
  const full = missing.length === 0;
  if (full) {
    for (const rel of expected) {
      const target = path.join(offline,'audio',rel);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.copyFileSync(path.join(root,'audio',rel), target);
    }
  }
  fs.writeFileSync(path.join(offline,'README.txt'), full
    ? 'Полная автономная версия. Откройте index.html в браузере. Внешние ссылки на источники требуют интернета.\n'
    : 'ВНИМАНИЕ: это только обновление HTML, без аудио. Распакуйте файлы сайта в существующую автономную папку, сохранив audio/.\nОтсутствуют в репозитории:\n' + missing.map(x=>'audio/'+x).join('\n')+'\n');
  const mode = full?'full':'update';
  fs.writeFileSync(path.join(out,'mode.txt'), mode+'\n');
  console.log('JS syntax OK; 14 audio mappings OK; offline mode:', mode);
  if (!full) console.warn('Missing audio:',missing.join(', '));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    '## Offline: '+mode+'\n'+(full?'14 local audio files included (presence/size only).\n':'Missing: '+missing.map(x=>'audio/'+x).join(', ')+'\n'));
  if (!full && process.env.REQUIRE_FULL === 'true') throw new Error('Full offline build requested; missing local audio.');
}
async function smoke(dir) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({headless:true,
    ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}: {})});
  try {
    const url = pathToFileURL(path.join(dir,'index.html')).href;
    for (const width of [1280,390]) {
      const context = await browser.newContext({viewport:{width,height:800}});
      // Reference websites/audio are intentionally not fetched or played in CI.
      await context.route(/^https?:\/\//, route => route.abort());
      const page = await context.newPage();
      const errors = [];
      const visitedLinks = new Set();
      page.on('pageerror', e => errors.push(e.message));
      const go = async route => {
        await page.goto(url + '#' + route);
        await page.reload({waitUntil:'domcontentloaded'});
        await page.locator('main h1').first().waitFor({state:'visible', timeout:5000});
        const heading = (await page.locator('main h1').first().innerText()).trim();
        assert(heading, 'no heading: '+route);
        if (route !== 'home') assert.notEqual(heading.replace(/\s+/g,' '),'Музыка уральских композиторов','Route fell back to home: '+route);
        for (const href of await page.locator('a[href^="#"]').evaluateAll(as=>as.map(a=>a.getAttribute('href')))) visitedLinks.add(href.slice(1));
        if (await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth+2))
          console.warn('Layout warning: horizontal overflow '+route+' @'+width);
      };
      await go('home');
      const authors = await page.evaluate(()=>rows.map(r=>r[0]));
      assert(authors.length >= 10, 'Composer entries unexpectedly missing');
      for (const route of ['p0','p1','p2','all',...authors,'end','about','dictionary','timeline','cards','random','match','listen','saved','progress','section0','section1','section2','music','errors','test']) await go(route);
      const known = new Set(await page.evaluate(()=>[...rows.map(r=>r[0]),...pieces.map(t=>'work-'+t.code)]));
      for (const key of ['home','p0','p1','p2','all','end','about','dictionary','timeline','cards','random','match','listen','saved','progress','section0','section1','section2','music','tune','errors','test']) known.add(key);
      for (const href of visitedLinks) assert(known.has(href), 'Unknown internal link: #'+href);
      await go('all');
      await page.locator('#find').fill('Фролов');
      assert(await page.locator('#catalog').innerText().then(s=>s.includes('Фролов')));
      await go('dictionary');
      await page.locator('#termSearch').fill('вальс');
      assert(await page.locator('#terms').innerText().then(s=>s.includes('Вальс')));
      await go('listen');
      assert.equal(await page.locator('[data-track]').count(), expected.length);
      await page.locator('#find').fill('Фролов');
      assert.equal(await page.locator('[data-track]').count(), 3);
      await go('frolov');
      if (await page.locator('#pianoPlay').count()) assert(await page.locator('#pianoPlay').isVisible());
      await page.locator('[data-pin="frolov"]').click();
      await go('saved');
      assert(await page.locator('[data-pin="frolov"]').isVisible());
      await go('test');
      await page.locator('.identity input').nth(0).fill('Анна');
      await page.locator('.identity input').nth(1).fill('Иванова');
      await page.locator('.identity button[type=submit]').click();
      assert.match(await page.locator('#quiz .qrow').first().textContent(), /Вопрос\s+1\s+из\s+20/i);
      await page.locator('.answers button').first().click();
      await page.reload();
      assert(await page.locator('.identity').innerText().then(s=>/Продолжить/i.test(s)));
      assert.deepEqual(errors, [], 'Browser uncaught JS errors');
      console.log(path.basename(dir)+' '+width+'px: routes, search, pins and quiz draft OK');
      await context.close();
    }
  } finally { await browser.close(); }
}
(async () => {
  stage();
  if (process.argv.includes('--stage-only')) return;
  await smoke(site);
  await smoke(offline);
})().catch(err=>{console.error(err); process.exitCode=1;});

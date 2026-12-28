// SEO и discoverability для поисковиков и ИИ-агентов: английские метатеги, Open Graph/Twitter,
// JSON-LD (VideoGame + FAQPage + HowTo), hreflang, llms.txt, robots.txt, sitemap.xml.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const html = readFileSync(root + 'dist/dictator_new_year_edition.html', 'utf8');
const head = html.slice(0, html.indexOf('</head>'));
const CYR = /[А-Яа-яЁё]/;

function metaContent(attr, name) {
  const re = new RegExp(`<meta[^>]*${attr}="${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*content="([^"]*)"`, 'i');
  const m = head.match(re);
  return m ? m[1] : null;
}

test('SEO: базовые метатеги на английском, без кириллицы', () => {
  const title = head.match(/<title>([^<]+)<\/title>/)[1];
  assert.match(title, /DICTATOR: New Year Edition/);
  assert.match(title, /strategy game/i);
  assert.ok(!CYR.test(title));
  const desc = metaContent('name', 'description');
  assert.ok(desc && desc.length >= 120 && desc.length <= 200, `description ${desc?.length}`);
  assert.ok(!CYR.test(desc));
  assert.match(desc, /free/i);
  assert.match(desc, /browser/i);
  assert.match(metaContent('name', 'keywords') || '', /strategy game/i);
  assert.match(metaContent('name', 'robots') || '', /index, follow/i);
  assert.equal(metaContent('name', 'author'), 'isalnikov');
  // все meta name/property в <head> — английские (без кириллицы)
  for (const m of head.matchAll(/<meta\s+(?:name|property)="([^"]+)"\s+content="([^"]*)"/g)) {
    assert.ok(!CYR.test(m[2]), `${m[1]}: кириллица в метатеге: ${m[2].slice(0, 60)}`);
  }
});

test('SEO: canonical, hreflang (en/ru/es/x-default), Open Graph и Twitter Card', () => {
  assert.match(head, /<link rel="canonical" href="https:\/\/isalnikov\.github\.io\/Dictator\/">/);
  for (const lang of ['en', 'ru', 'es']) assert.ok(head.includes(`<link rel="alternate" hreflang="${lang}" href="https://isalnikov.github.io/Dictator/?lang=${lang}">`), `hreflang ${lang}`);
  assert.match(head, /hreflang="x-default" href="https:\/\/isalnikov\.github\.io\/Dictator\/"/);
  assert.equal(metaContent('property', 'og:type'), 'website');
  assert.match(metaContent('property', 'og:title') || '', /DICTATOR/);
  assert.ok((metaContent('property', 'og:description') || '').length > 80);
  assert.equal(metaContent('property', 'og:url'), 'https://isalnikov.github.io/Dictator/');
  assert.equal(metaContent('property', 'og:image'), 'https://isalnikov.github.io/Dictator/og-cover.png');
  assert.equal(metaContent('property', 'og:image:width'), '1200');
  assert.equal(metaContent('property', 'og:image:height'), '630');
  assert.equal(metaContent('name', 'twitter:card'), 'summary_large_image');
  assert.equal(metaContent('name', 'twitter:image'), 'https://isalnikov.github.io/Dictator/og-cover.png');
  assert.ok(existsSync(root + 'final/og-cover.png'), 'og-cover.png в final/');
});

test('SEO: JSON-LD (VideoGame, WebSite, FAQPage, HowTo) валиден и на английском', () => {
  const m = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(m, 'JSON-LD присутствует');
  assert.ok(!CYR.test(m[1]), 'JSON-LD без кириллицы');
  const data = JSON.parse(m[1]);
  const graph = data['@graph'];
  const byType = (t) => graph.find((x) => x['@type'] === t);
  const game = byType('VideoGame');
  assert.ok(game);
  assert.equal(game.name, 'DICTATOR: New Year Edition');
  assert.equal(game.offers.price, '0');
  assert.equal(game.isAccessibleForFree, true);
  assert.deepEqual(game.inLanguage, ['en', 'ru', 'es']);
  assert.equal(game.playMode, 'SinglePlayer');
  assert.ok(game.genre.includes('Strategy'));
  assert.ok(game.description.length > 150);
  assert.ok(game.featureList.length >= 6);
  assert.ok(game.screenshot.length >= 3);
  assert.ok(byType('WebSite'));
  const faq = byType('FAQPage');
  assert.ok(faq.mainEntity.length >= 6);
  for (const q of faq.mainEntity) {
    assert.ok(q.name && q.acceptedAnswer.text.length > 30);
    assert.ok(!CYR.test(q.name + q.acceptedAnswer.text));
  }
  const howto = byType('HowTo');
  assert.ok(howto.step.length >= 4);
  assert.ok(!CYR.test(JSON.stringify(howto)));
});

test('SEO: noscript-фолбэк с описанием игры и ссылками', () => {
  const m = html.match(/<noscript>([\s\S]*?)<\/noscript>/);
  assert.ok(m, 'noscript присутствует');
  assert.match(m[1], /<h1>/);
  assert.match(m[1], /isalnikov\.github\.io\/Dictator/);
  assert.match(m[1], /llms\.txt/);
  assert.ok(!CYR.test(m[1]), 'noscript на английском');
});

test('AI/SEO-файлы: llms.txt, robots.txt, sitemap.xml (для Pages и релиза)', () => {
  for (const f of ['llms.txt', 'robots.txt', 'sitemap.xml']) {
    assert.ok(existsSync(root + f), `${f} в корне`);
    const s = readFileSync(root + f, 'utf8');
    assert.ok(!CYR.test(s), `${f}: без кириллицы`);
  }
  // SEO-файлы попадают в релизный пакет final/ (и gh-pages)
  for (const f of ['llms.txt', 'robots.txt', 'sitemap.xml', 'og-cover.png']) assert.ok(existsSync(root + 'final/' + f), `final/${f}`);
  const llms = readFileSync(root + 'llms.txt', 'utf8');
  assert.match(llms, /^# DICTATOR: New Year Edition/m);
  assert.match(llms, /## Play now/);
  assert.match(llms, /\?lang=en/);
  assert.match(llms, /207 events/);
  assert.match(llms, /24 playable|24 characters/i);
  assert.match(llms, /Quick start for AI agents/);
  assert.match(llms, /data-testid/);
  const robots = readFileSync(root + 'robots.txt', 'utf8');
  assert.match(robots, /Allow: \//);
  assert.match(robots, /llms\.txt/);
  assert.match(robots, /Sitemap: https:\/\/isalnikov\.github\.io\/Dictator\/sitemap\.xml/);
  const sitemap = readFileSync(root + 'sitemap.xml', 'utf8');
  assert.match(sitemap, /<urlset/);
  for (const lang of ['en', 'ru', 'es']) assert.match(sitemap, new RegExp(`hreflang="${lang}"`));
  assert.match(sitemap, /<loc>https:\/\/isalnikov\.github\.io\/Dictator\/<\/loc>/);
});

import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_HOST = 'paisatrack-blond.vercel.app';
const INDEXNOW_KEY = '4211ed8bf3eefbf9d2c5daa410feb414';
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

function readUrlsFromSitemap(sitemapPath) {
  if (!fs.existsSync(sitemapPath)) {
    return [`https://${DEFAULT_HOST}/`];
  }
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const matches = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)];
  const urls = matches.map((m) => m[1].trim()).filter(Boolean);
  return urls.length > 0 ? urls : [`https://${DEFAULT_HOST}/`];
}

async function main() {
  const cliUrls = process.argv.slice(2).filter((arg) => arg.startsWith('http'));
  const sitemapPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
  const urlList = cliUrls.length > 0 ? cliUrls : readUrlsFromSitemap(sitemapPath);

  const firstUrl = new URL(urlList[0]);
  const host = firstUrl.host || DEFAULT_HOST;
  const keyLocation = `${firstUrl.protocol}//${host}/${INDEXNOW_KEY}.txt`;

  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation,
    urlList,
  };

  console.log('Submitting URLs to IndexNow:', JSON.stringify(payload, null, 2));

  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  const bodyText = await response.text();
  if (!response.ok) {
    console.error(`IndexNow submission failed (${response.status}): ${bodyText}`);
    process.exitCode = 1;
    return;
  }

  console.log(`IndexNow ping succeeded (${response.status} ${response.statusText}).`);
  if (bodyText) {
    console.log(bodyText);
  }
}

main().catch((err) => {
  console.error('IndexNow submission error:', err);
  process.exitCode = 1;
});

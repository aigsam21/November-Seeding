
import fs from 'node:fs';

const token = process.env.APIFY_TOKEN;
if (!token) throw new Error('Missing APIFY_TOKEN');

const test = process.env.TEST_MODE === 'true';
const file = 'instagram_metrics.json';

const outputFile = test
  ? 'instagram_metrics_test.json'
  : file;

const all = JSON.parse(
  fs.readFileSync('instagram_videos.json', 'utf8')
);

const selected = test ? all.slice(0, 5) : all;

const old = fs.existsSync(file)
  ? JSON.parse(fs.readFileSync(file, 'utf8'))
  : { videos: [] };

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

function getCode(url) {
  return String(url || '')
    .match(/\/(?:reel|reels|p|tv)\/([^/?#]+)/)?.[1];
}

function getViews(item) {
  const candidates = [
    item.videoPlayCount,
    item.videoViewCount,
    item.playCount,
    item.viewCount
  ];

  for (const raw of candidates) {
    if (
      typeof raw !== 'number' &&
      !(
        typeof raw === 'string' &&
        /^\d+$/.test(raw.trim())
      )
    ) continue;

    const views = Number(raw);

    if (
      Number.isFinite(views) &&
      views >= 0
    ) return views;
  }

  return null;
}

const sources = new Map();

for (const v of selected) {
  const id = getCode(v.url) || v.shortCode;

  if (id && !sources.has(id)) {
    sources.set(id, v);
  }
}

// Preserve previous metrics.

const results = new Map();

for (const v of old.videos || []) {
  const id = v.shortCode
    || getCode(v.url)
    || v.video_id;

  const source = sources.get(id);

  if (
    !source ||
    typeof v.views !== 'number' ||
    !Number.isFinite(v.views) ||
    v.views < 0
  ) continue;

  results.set(id, {
    ...v,
    ...source,
    platform: 'Instagram',
    video_id: id,
    shortCode: id,
    views: v.views
  });
}

// Download and save Instagram covers.

async function saveCover(item, id, previous) {
  const folder = test
    ? 'covers_test/instagram'
    : 'covers/instagram';

  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return null;
  }

  const candidates = [
    item.displayUrl,
    item.thumbnailUrl,
    item.coverUrl,
    item.thumbnail_src,
    ...(Array.isArray(item.images)
      ? item.images
      : [])
  ];

  for (const url of candidates) {
    if (
      typeof url !== 'string' ||
      !url.startsWith('https://')
    ) continue;

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(20000),
        headers: {
          'User-Agent': 'Mozilla/5.0'
        }
      });

      const type = (
        response.headers.get('content-type') || ''
      ).split(';')[0];

      const ext = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp'
      }[type];

      if (!response.ok || !ext) continue;

      const bytes = Buffer.from(
        await response.arrayBuffer()
      );

      if (
        !bytes.length ||
        bytes.length > 10000000
      ) continue;

      fs.mkdirSync(folder, {
        recursive: true
      });

      const path = `${folder}/${id}.${ext}`;

      fs.writeFileSync(path, bytes);

      return path;

    } catch (error) {
      console.warn(
        `Cover ${id}: ${error.message}`
      );
    }
  }

  return previous?.cover_url || null;
}

// Apify Instagram scraper.

async function scrape(batch, type) {
  const resp = await fetch(
    'https://api.apify.com/v2/acts/apify~instagram-scraper/runs?maxTotalChargeUsd=1',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        directUrls: batch.map(v => v.url),
        resultsType: type,
        resultsLimit: 1
      })
    }
  );

  if (!resp.ok) {
    throw new Error(
      `Apify start failed: ${resp.status}`
    );
  }

  const run = (await resp.json()).data;
  let state = run.status;

  const terminal = [
    'SUCCEEDED',
    'FAILED',
    'ABORTED',
    'TIMED-OUT'
  ];

  for (
    let i = 0;
    i < 100 && !terminal.includes(state);
    i++
  ) {
    await sleep(6000);

    const check = await fetch(
      `https://api.apify.com/v2/actor-runs/${run.id}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!check.ok) {
      throw new Error(
        `Status failed: ${check.status}`
      );
    }

    state = (await check.json()).data.status;
  }

  if (state !== 'SUCCEEDED') {
    throw new Error(`Apify run: ${state}`);
  }

  const dataset = await fetch(
    `https://api.apify.com/v2/datasets/${run.defaultDatasetId}/items?format=json&clean=true`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!dataset.ok) {
    throw new Error(
      `Dataset failed: ${dataset.status}`
    );
  }

  return dataset.json();
}

let failedBatches = 0;
let stopCollection = false;

const matchedIds = new Set();
const matchedCovers = new Set();

const videos = [...sources.values()];

console.log(`Total source links: ${all.length}`);
console.log(`Selected: ${selected.length}`);
console.log(`Unique inputs: ${videos.length}`);
console.log(`Preserved metrics: ${results.size}`);

const groups = [
  {
    type: 'reels',
    videos: videos.filter(v =>
      /\/reels?\//.test(v.url)
    )
  },
  {
    type: 'posts',
    videos: videos.filter(v =>
      !/\/reels?\//.test(v.url)
    )
  }
];

for (const group of groups) {
  if (stopCollection) break;

  for (
    let offset = 0;
    offset < group.videos.length;
    offset += 25
  ) {
    const batch = group.videos.slice(
      offset, offset + 25
    );

    const allowed = new Set(
      batch.map(v =>
        getCode(v.url) || v.shortCode
      )
    );

    try {
      const items = await scrape(
        batch, group.type
      );

      const found = new Set();

      for (const item of items) {
        if (item.error || item.errorCode) {
          continue;
        }

        const id = item.shortCode
          || getCode(item.url);

        const source = sources.get(id);

        if (!source || !allowed.has(id)) {
          continue;
        }

        const previous = results.get(id);

        const views = getViews(item);

        const cover_url = await saveCover(
          item,
          id,
          previous
        );

        if (
          cover_url &&
          fs.existsSync(cover_url)
        ) {
          matchedCovers.add(id);
        }

        results.set(id, {
          ...previous,
          ...source,
          platform: 'Instagram',
          video_id: id,
          shortCode: id,
          url: item.url || source.url,
          views: views ?? previous?.views ?? null,
          cover_url,
          likes: item.likesCount
            ?? previous?.likes
            ?? null,
          comments: item.commentsCount
            ?? previous?.comments
            ?? null,
          timestamp: item.timestamp
            ?? previous?.timestamp
            ?? null,
          views_updated_at: views !== null
            ? new Date().toISOString()
            : previous?.views_updated_at ?? null
        });

        if (views !== null) {
          found.add(id);
          matchedIds.add(id);
        }
      }

      console.log(
        `${group.type}: ` +
        `${found.size}/${batch.length} matched`
      );

    } catch (error) {
      failedBatches++;

      console.error(
        `Batch failed: ${error.message}`
      );

      if (
        /Apify start failed: (401|402|403|429)\b/
          .test(error.message)
      ) {
        stopCollection = true;
        break;
      }
    }
  }
}

if (!matchedIds.size && !matchedCovers.size) {
  throw new Error(
    'No valid Instagram results; metrics unchanged'
  );
}

const output = {
  updated_at: new Date().toISOString(),
  test_mode: test,
  partial:
    failedBatches > 0 ||
    stopCollection ||
    matchedIds.size < videos.length ||
    matchedCovers.size < videos.length,
  videos: [...results.values()]
};

fs.writeFileSync(
  outputFile,
  JSON.stringify(output, null, 2) + '\n'
);

console.log(`Total source links: ${all.length}`);
console.log(`New matches: ${matchedIds.size}`);
console.log(`Saved videos: ${results.size}`);
console.log(`Failed batches: ${failedBatches}`);
console.log(`Partial: ${output.partial}`);

console.log(
  `Covers available: ${
    output.videos.filter(v =>
      v.cover_url &&
      fs.existsSync(v.cover_url)
    ).length
  }/${videos.length}`
);

console.log(`Mode: ${test ? 'TEST' : 'FULL'}`);
console.log(`Saved to: ${outputFile}`);

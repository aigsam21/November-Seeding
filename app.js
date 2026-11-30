
const f = n => Number(n || 0).toLocaleString('ko-KR');

const esc = x => String(x ?? '').replace(
    /[&<>"']/g,
    c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[c]
);

const root = document.querySelector('#report');

const heading = (n, t) => `
<h2><b class="number">${n}</b>${t}</h2>`;

const card = (a, b, cls = '') => `
<div class="metric ${cls}">
    <small>${a}</small>
    <strong>${b}</strong>
</div>`;

const table = (heads, rows) => `
<div class="scroll">
<table>
<thead>
<tr>${heads.map(x => `<th>${x}</th>`).join('')}</tr>
</thead>
<tbody>
${rows.map(([cls, ...cells]) => `
<tr class="${cls}">
${cells.map(x => `<td>${x}</td>`).join('')}
</tr>`).join('')}
</tbody>
</table>
</div>`;

const owners = ['강미경', '신유', '유연식']
    .map(n =>
        (DATA.owner || []).find(r => r[0] === n)
        || [n, 0, 0]
    );

const total = DATA.total || [0, 0];

const levels = Array.isArray(DATA.level)
    ? DATA.level.filter(r => Number(r[1]) > 0)
    : [];

const venn = DATA.venn || {};

const platformCount = name =>
    (DATA.platform || []).find(r => r[0] === name)?.[2] || 0;

const hist = [
    [145,145,106,106,153,131,108,98,168,116,117,117],
    [119,119,108,107,116,106,106,95,147,99,120,118],
    [100,100,101,97,171,134,108,101,99,98,132,131],
    [364,364,315,310,440,371,322,294,414,313,369,366]
];

const pairs = a => Array.from(
    {length: a.length / 2},
    (_, i) => `
    <strong>${a[2*i]}</strong>
    <span class="secondary">/ ${a[2*i+1]}</span>`
);


// 01. Общие показатели

root.innerHTML = `
<section>

${heading('01', '11월 콘텐츠 및 크리에이터 현황')}

<div class="metrics summary">
    ${card('총 콘텐츠', f(total[1]) + '<sub>개</sub>', 'black')}
    ${card('총 크리에이터', f(total[0]) + '<sub>명</sub>')}
</div>

<p class="note">
크리에이터 ID 및 콘텐츠 URL 중복 제거 기준
</p>

</section>

<section class="owner" id="owner"></section>

<section class="history">

<h2>5–11월 콘텐츠 및 크리에이터 현황</h2>

<p class="note">월별 콘텐츠 / 크리에이터 수</p>

${table(
    [
        '담당자',
        ...Array.from(
            {length: 7},
            (_, i) => `${i+5}월<small>콘텐츠 / 크리에이터</small>`
        )
    ],
    hist.map((a, i) => [
        i === 3 ? 'total' : '',
        i === 3 ? 'TOTAL' : owners[i][0],
        ...pairs([
            ...a,
            ...(i === 3
                ? [total[1], total[0]]
                : [owners[i][2], owners[i][1]])
        ])
    ])
)}

</section>

<section id="views"></section>

<section>

${heading('04', '콘텐츠가 게시된 플랫폼')}

<div class="chartcard">

<svg
    class="venn"
    viewBox="0 0 560 310"
    style="width:100%;max-width:700px;display:block;margin:auto"
    role="img"
    aria-label="플랫폼별 크리에이터 현황">

    <circle
        cx="205" cy="150" r="140"
        fill="#376ab2"
        fill-opacity=".18"
        stroke="#376ab2"/>

    <circle
        cx="355" cy="150" r="105"
        fill="#cf6898"
        fill-opacity=".20"
        stroke="#cf6898"/>

    <circle
        cx="285" cy="190" r="30"
        fill="#aaa"
        fill-opacity=".35"
        stroke="#888"/>

    <g text-anchor="middle" fill="currentColor">

        <text x="155" y="105" font-size="17">
            TikTok
        </text>

        <text x="155" y="140" font-size="34" font-weight="bold">
            ${venn.tiktokOnly ?? '—'}
        </text>

        <text x="285" y="100" font-size="16">
            Both
        </text>

        <text x="285" y="135" font-size="30" font-weight="bold">
            ${venn.bothOnly ?? '—'}
        </text>

        <text x="405" y="105" font-size="17">
            Instagram
        </text>

        <text x="405" y="140" font-size="34" font-weight="bold">
            ${venn.instagramOnly ?? '—'}
        </text>

        <text x="285" y="184" font-size="12">
            기타
        </text>

        <text x="285" y="205" font-size="21" font-weight="bold">
            ${venn.allThree ?? '—'}
        </text>

        <text x="285" y="238" font-size="11">
            YouTube · Facebook
        </text>

    </g>

</svg>

<div class="metrics platform-counts">

    ${card('TikTok · 콘텐츠', f(platformCount('TikTok')) + '개')}

    ${card('Instagram · 콘텐츠', f(platformCount('Instagram')) + '개')}

    ${card('기타 · 콘텐츠', f(platformCount('기타')) + '개')}

</div>

</div>

</section>

<section id="creator-levels">

${heading('05', '크리에이터 Level별 현황')}

<div class="chartcard">

${levels.length
    ? levels.map(([n, c]) => {

        const percent = total[0]
            ? c / total[0] * 100
            : 0;

        return `
        <div class="item level"
             style="grid-template-columns:100px 1fr 110px">

            <div>${esc(n)}</div>

            <div class="track">
                <div class="bar"
                     style="width:${percent}%">
                </div>
            </div>

            <div class="nums">
                ${f(c)}명 · ${percent.toFixed(1)}%
            </div>

        </div>`;
    }).join('')
    : '<p class="note">크리에이터 레벨 데이터 집계 대기 중</p>'
}

</div>

</section>

<section id="content-gallery">

${heading('06', '전체 콘텐츠 현황 — 조회수 순')}

<div id="gallery-summary" class="note">
    콘텐츠 로딩 중...
</div>

<div id="gallery-grid" class="gallery-grid"></div>

</section>
`;


// 02 и 03. KPI и просмотры

function render(groups) {

    const videos = groups.flatMap(g => g.videos || []);

    const sum = a => a.reduce(
        (s, v) => s + v.views,
        0
    );

    const value = a => a.length
        ? f(sum(a))
        : '—';

    const own = n => videos.filter(v => v.owner === n);

    document.querySelector('#owner').innerHTML = `

    ${heading('02', '담당자별 11월 KPI')}

    ${table(
        ['담당자', '콘텐츠', '크리에이터', '조회수'],
        [
            ...owners.map(([n, c, v]) => [
                '',
                n,
                f(v) + '개',
                f(c) + '명',
                value(own(n))
            ]),
            [
                'total',
                'TOTAL',
                f(total[1]) + '개',
                f(total[0]) + '명',
                value(videos)
            ]
        ]
    )}`;

    const top = [...videos]
        .sort((a, b) => b.views - a.views)
        .slice(0, 10);

    document.querySelector('#views').innerHTML = `

    ${heading('03', '11월 조회수 분석')}

    <div class="metrics">

        ${card('TOTAL VIEWS', value(videos), 'black')}

        ${groups.map(g =>
            card(g.name + ' 조회수', value(g.videos))
        ).join('')}

        ${card(
            'AVERAGE VIEWS',
            videos.length
                ? f(Math.round(sum(videos) / videos.length))
                : '—'
        )}

        ${card('조회수 확인 영상', f(videos.length) + '개')}

    </div>

    <h3>조회수 TOP 10</h3>

    ${table(
        ['순위', '플랫폼', '담당자', '크리에이터', '조회수', '영상'],
        top.length
            ? top.map((v, i) => [
                '',
                i + 1,
                esc(v.platform),
                esc(v.owner),
                esc(v.creator),
                f(v.views),
                link(v)
            ])
            : [['', '—', '—', '—', '집계 대기', '—', '—']]
    )}

    `;
}


// Безопасные ссылки

function link(v) {

    try {

        const u = new URL(v.url);

        if (
            u.protocol === 'https:' &&
            /(^|\.)(tiktok|instagram)\.com$/.test(u.hostname)
        ) {
            return `
            <a href="${esc(u.href)}"
               target="_blank"
               rel="noopener noreferrer">
                ${esc(v.platform)} ↗
            </a>`;
        }

    } catch {}

    return '—';
}


// Нормализация ссылок

const norm = u => String(u ?? '')
    .split(/[?#]/)[0]
    .replace(/\/+$/, '');

const code = u => String(u ?? '')
    .match(/\/(?:reels?|p|tv)\/([^/?#]+)/)?.[1];


// Загрузка JSON

async function getReportJSON(path) {

    const response = await fetch(
        './' + path + '?t=' + Date.now(),
        {cache: 'no-store'}
    );

    if (!response.ok) {
        throw new Error(path);
    }

    return response.json();
}

function asList(data, key) {

    if (Array.isArray(data)) return data;

    return Array.isArray(data?.[key])
        ? data[key]
        : [];
}


// Загрузка просмотров

async function load(name, metric, input) {

    try {

        const [m, source] = await Promise.all([
            getReportJSON(metric),
            getReportJSON(input)
        ]);

        const src = asList(source, 'videos');

        const ids = new Set(
            src.map(v =>
                name === 'Instagram'
                    ? code(v.url)
                    : String(v.video_id || '')
            ).filter(Boolean)
        );

        const urls = new Set(
            src.map(v => norm(v.url)).filter(Boolean)
        );

        const unique = new Map();

        for (const v of m.videos || []) {

            if (
                !v.video_id ||
                !Number.isFinite(v.views) ||
                v.views < 0
            ) {
                continue;
            }

            const exact =
                ids.has(String(v.video_id)) ||
                urls.has(norm(v.url)) ||
                (
                    v.original_url &&
                    urls.has(norm(v.original_url))
                ) ||
                (
                    v.source_url &&
                    urls.has(norm(v.source_url))
                );

            if (!exact) continue;

            unique.set(
                String(v.video_id),
                {...v, platform: name}
            );
        }

        return {
            name,
            videos: [...unique.values()],
            status: m.test_mode
                ? '테스트'
                : '수집 완료',
            date: m.updated_at
        };

    } catch (e) {

        console.error(name, e);

        return {
            name,
            videos: [],
            status: '데이터 로드 실패'
        };
    }
}


// Первоначальное отображение

const groups = [
    {
        name: 'TikTok',
        videos: [],
        status: '로딩 중'
    },
    {
        name: 'Instagram',
        videos: [],
        status: '로딩 중'
    }
];

render(groups);


// Независимая загрузка каждой платформы

load(
    'TikTok',
    'metrics.json',
    'tiktok_videos.json'
).then(result => {
    groups[0] = result;
    render(groups);
});

load(
    'Instagram',
    'instagram_metrics.json',
    'instagram_videos.json'
).then(result => {
    groups[1] = result;
    render(groups);
});


// 05. Interactive creator levels

function safeProfileURL(value) {

    try {

        const u = new URL(value);

        if (
            u.protocol === 'https:' &&
            /(^|\.)(tiktok|instagram|youtube|facebook)\.com$/
                .test(u.hostname)
        ) return u.href;

    } catch {}

    return '';
}

function followerNumber(value) {

    const s = String(value ?? '')
        .trim()
        .replace(/,/g, '');

    const match = s.match(
        /^(\d+(?:\.\d+)?)\s*([KM])?$/i
    );

    if (!match) return null;

    return Number(match[1]) *
        (match[2]?.toUpperCase() === 'M'
            ? 1000000
            : match[2]?.toUpperCase() === 'K'
                ? 1000
                : 1);
}

function creatorLevel(n) {

    if (n === null) return '';
    if (n < 10000) return 'Nano';
    if (n < 50000) return 'Micro';
    if (n < 100000) return 'Mid';
    if (n < 500000) return 'Macro';

    return 'Mega';
}

async function initCreatorLevels() {

    const section = document.querySelector(
        '#creator-levels'
    );

    if (!section) return;

    const chart = section.querySelector('.chartcard');

    try {

        const raw = await getReportJSON('creators.json');

        const unique = new Map();

        for (const c of asList(raw, 'creators')) {

            const id = String(
                c.creator || c.creator_id ||
                c.username || c.id || ''
            ).trim().replace(/^@/, '');

            if (!id) continue;

            const followers = followerNumber(
                c.followers ?? c.follower_count ??
                c.followers_count ?? c.followerCount
            );

            const links = [];

            function addLink(value) {

                const url = safeProfileURL(value);

                if (url && !links.includes(url)) {
                    links.push(url);
                }
            }

            [
                c.profile_url,
                c.profileUrl,
                c.profile,
                c.link,
                c.url,
                c.tiktok,
                c.instagram
            ].forEach(addLink);

            const extra = c.links || c.profiles || [];

            if (Array.isArray(extra)) {

                extra.forEach(p => addLink(
                    typeof p === 'string'
                        ? p
                        : p?.url || p?.link || p?.profile_url
                ));

            } else if (extra && typeof extra === 'object') {

                Object.values(extra).forEach(p =>
                    addLink(
                        typeof p === 'string'
                            ? p
                            : p?.url || p?.link || p?.profile_url
                    )
                );
            }

            const key = id.toLowerCase();
            const previous = unique.get(key);

            unique.set(key, {
                id,
                followers: Math.max(
                    followers ?? -1,
                    previous?.followers ?? -1
                ),
                links: [...new Set([
                    ...(previous?.links || []),
                    ...links
                ])]
            });
        }

        const creators = [...unique.values()];

        if (!creators.length) {
            throw new Error('No creators found');
        }

        const order = [
            'Nano', 'Micro', 'Mid', 'Macro', 'Mega'
        ];

        chart.innerHTML = order.map(level => {

            const list = creators.filter(c =>
                c.followers >= 0 &&
                creatorLevel(c.followers) === level
            ).sort((a, b) =>
                b.followers - a.followers
            );

            if (!list.length) return '';

            const percent = total[0]
                ? list.length / total[0] * 100
                : 0;

            return `
            <details class="creator-level">

                <summary class="item level"
                    style="grid-template-columns:100px 1fr 130px">

                    <div>${esc(level)}</div>

                    <div class="track">
                        <div class="bar"
                            style="width:${percent}%">
                        </div>
                    </div>

                    <div class="nums">
                        ${f(list.length)}명 ·
                        ${percent.toFixed(1)}%
                        <span class="level-arrow">⌄</span>
                    </div>

                </summary>

                <div class="creator-level-list">

                    ${table(
                        ['Creator ID', '팔로워 수', 'Link'],
                        list.map(c => [
                            '',
                            esc(c.id),
                            f(c.followers),
                            c.links.map(url => `
                                <a href="${esc(url)}"
                                   target="_blank"
                                   rel="noopener noreferrer">
                                    ${url.includes('tiktok.com')
                                        ? 'TikTok'
                                        : url.includes('instagram.com')
                                            ? 'Instagram'
                                            : 'Profile'} ↗
                                </a>
                            `).join(' · ') || '—'
                        ])
                    )}

                </div>

            </details>`;

        }).join('');

        const unknown = creators.filter(
            c => c.followers < 0
        ).length;

        if (unknown) {

            chart.insertAdjacentHTML(
                'beforeend',
                `<p class="note">
                    팔로워 수 미확인: ${f(unknown)}명
                </p>`
            );
        }

    } catch (error) {

        console.error('Creator levels:', error);

        chart.insertAdjacentHTML(
            'beforeend',
            '<p class="note">크리에이터 목록 로드 실패</p>'
        );
    }
}


// 06. All content gallery

function galleryVideoId(v, platform) {

    if (platform === 'Instagram') {

        return code(v.url) ||
            v.shortCode ||
            v.video_id ||
            '';
    }

    return String(v.video_id || '') ||
        String(v.url || '')
            .match(/\/video\/(\d+)/)?.[1] ||
        '';
}

async function loadGalleryPlatform(
    platform, input, metric
) {

    const source = asList(
        await getReportJSON(input),
        'videos'
    );

    let metrics = [];

    if (metric) {

        try {

            metrics = asList(
                await getReportJSON(metric),
                'videos'
            );

        } catch (error) {

            console.error(metric, error);
        }
    }

    const byId = new Map();
    const byUrl = new Map();

    for (const m of metrics) {

        const id = galleryVideoId(m, platform);

        if (id) byId.set(id, m);

        for (const url of [
            m.url,
            m.original_url,
            m.source_url
        ]) {

            if (url) byUrl.set(norm(url), m);
        }
    }

    const unique = new Map();

    for (const s of source) {

        const id = galleryVideoId(s, platform);

        const m =
            (id && byId.get(id)) ||
            byUrl.get(norm(s.url)) ||
            {};

        const resolvedId =
            galleryVideoId(m, platform) || id;

        const key = resolvedId ||
            norm(s.url);

        if (!key || unique.has(key)) continue;

        unique.set(key, {
            ...m,
            ...s,
            platform,
            url: m.url || s.url,
            views: Number.isFinite(m.views) &&
                m.views >= 0
                ? m.views
                : null,
            cover_url: m.cover_url || null
        });
    }

    return [...unique.values()];
}

function safeCoverPath(value) {

    const path = String(value || '');

    if (
        /^covers\/(?:tiktok|instagram)\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i
            .test(path)
    ) return './' + path;

    return '';
}

function platformIcon(platform, url) {

    if (platform === 'TikTok') return '♪';
    if (platform === 'Instagram') return '◎';

    if (
        String(url).includes('youtube') ||
        String(url).includes('youtu.be')
    ) return '▶';

    if (
        String(url).includes('facebook') ||
        String(url).includes('fb.watch')
    ) return 'f';

    return '↗';
}

function safeVideoURL(value) {

    try {

        const u = new URL(value);

        if (
            u.protocol === 'https:' &&
            /(^|\.)(tiktok\.com|instagram\.com|youtube\.com|youtu\.be|facebook\.com|fb\.watch)$/
                .test(u.hostname)
        ) return u.href;

    } catch {}

    return '';
}

function renderGallery(videos) {

    const grid = document.querySelector(
        '#gallery-grid'
    );

    const summary = document.querySelector(
        '#gallery-summary'
    );

    const sorted = [...videos].sort(
        (a, b) =>
            (b.views ?? -1) - (a.views ?? -1)
    );

    summary.textContent =
        `전체 콘텐츠 ${f(sorted.length)}개 · ` +
        `조회수 확인 ${f(sorted.filter(
            v => v.views !== null
        ).length)}개`;

    grid.innerHTML = sorted.map(v => {

        const cover = safeCoverPath(v.cover_url);
        const url = safeVideoURL(v.url);

        const icon = platformIcon(
            v.platform, v.url
        );

        const platformClass =
            v.platform === 'TikTok'
                ? 'tiktok'
                : v.platform === 'Instagram'
                    ? 'instagram'
                    : 'other';

        const content = `
            <div class="gallery-cover">

                <div class="gallery-placeholder">
                    <span>▶</span>
                    <small>콘텐츠 보기</small>
                </div>

                ${cover ? `
                    <img src="${esc(cover)}"
                         loading="lazy"
                         decoding="async"
                         alt="${esc(v.creator || '')}">
                ` : ''}

                <span class="gallery-platform ${platformClass}"
                      title="${esc(v.platform)}">
                    ${icon}
                </span>

                <span class="gallery-views">
                    ${v.views === null
                        ? '조회수 미확인'
                        : '▶ ' + f(v.views)}
                </span>

            </div>

            <div class="gallery-info">

                <strong class="gallery-creator">
                    ${esc(v.creator || '—')}
                </strong>

                <div class="gallery-product">
                    ${esc(v.product || '제품 미확인')}
                </div>

                <div class="gallery-meta">
                    <span>${esc(v.country || '—')}</span>
                    <span>${esc(v.owner || '—')}</span>
                </div>

            </div>`;

        return url
            ? `<a class="gallery-card"
                  href="${esc(url)}"
                  target="_blank"
                  rel="noopener noreferrer">
                  ${content}
               </a>`
            : `<div class="gallery-card">
                  ${content}
               </div>`;

    }).join('');

    grid.querySelectorAll('img').forEach(img => {

        const hide = () => {
            img.style.display = 'none';
        };

        img.addEventListener('error', hide);

        if (img.complete && !img.naturalWidth) {
            hide();
        }
    });
}

async function initContentGallery() {

    const result = await Promise.allSettled([

        loadGalleryPlatform(
            'TikTok',
            'tiktok_videos.json',
            'metrics.json'
        ),

        loadGalleryPlatform(
            'Instagram',
            'instagram_videos.json',
            'instagram_metrics.json'
        ),

        loadGalleryPlatform(
            '기타',
            'other_videos.json',
            null
        )

    ]);

    const videos = result.flatMap(r =>
        r.status === 'fulfilled'
            ? r.value
            : []
    );

    renderGallery(videos);

    if (result.some(r => r.status === 'rejected')) {

        document.querySelector(
            '#gallery-summary'
        ).textContent += ' · 일부 데이터 로드 실패';
    }
}


// Initialize new sections

initCreatorLevels();
initContentGallery();

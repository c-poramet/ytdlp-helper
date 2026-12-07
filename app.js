'use strict';
const $ = id => document.getElementById(id);

/* ---------- Data ---------- */
const RULES = [
  { id: 'normalize', name: 'Normalize link', desc: 'Turns youtu.be, shorts, embed, live, music and mobile links into a standard watch?v= link.', def: true },
  { id: 'list', name: 'list=', desc: 'Removes the playlist reference so only the single video downloads.', def: true, params: ['list'] },
  { id: 'index', name: 'index=', desc: 'Removes the position in the playlist.', def: true, params: ['index'] },
  { id: 'radio', name: 'start_radio= / rv=', desc: 'Removes Mix and radio markers.', def: true, params: ['start_radio', 'rv'] },
  { id: 'si', name: 'si= / pp= / feature=', desc: 'Removes share and source identifiers.', def: true, params: ['si', 'pp', 'feature', 'ab_channel', 'source_ve_path', 'embeds_referring_euri'] },
  { id: 'utm', name: 'utm_* tracking', desc: 'Removes utm_source, utm_medium and the rest.', def: true, test: k => k.startsWith('utm_') },
  { id: 't', name: 't= / start= timestamp', desc: 'Removes the start time. Turn this off to keep it in the link.', def: true, params: ['t', 'start'] },
  { id: 'keepList', name: 'Keep list= for playlist presets', desc: 'Skips the list= rule when a playlist preset is selected.', def: true, meta: true },
  { id: 'onlyV', name: 'Keep only v=', desc: 'Strict mode. Removes every parameter except the video ID.', def: false }
];

const PRESETS = [
  { g: 'Video', id: 'best', n: 'Best quality', d: 'Best video and audio, any container.', a: ['-f', 'bv*+ba/b'] },
  { g: 'Video', id: 'mp4', n: 'MP4 compatible', d: 'H.264 and AAC in an MP4 that plays everywhere.', a: ['-f', 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b', '--merge-output-format', 'mp4'] },
  { g: 'Video', id: 'mkv', n: 'MKV remux', d: 'Best streams merged into MKV, no re-encoding.', a: ['-f', 'bv*+ba/b', '--merge-output-format', 'mkv'] },
  { g: 'Video', id: '2160', n: 'Up to 4K', d: 'Best stream up to 2160p.', a: ['-f', 'bv*[height<=2160]+ba/b[height<=2160]'] },
  { g: 'Video', id: '1440', n: 'Up to 1440p', d: 'Best stream up to 1440p.', a: ['-f', 'bv*[height<=1440]+ba/b[height<=1440]'] },
  { g: 'Video', id: '1080', n: 'Up to 1080p', d: 'Best stream up to 1080p.', a: ['-f', 'bv*[height<=1080]+ba/b[height<=1080]'] },
  { g: 'Video', id: '720', n: 'Up to 720p', d: 'Best stream up to 720p.', a: ['-f', 'bv*[height<=720]+ba/b[height<=720]'] },
  { g: 'Video', id: '480', n: 'Up to 480p', d: 'Small files for slow connections.', a: ['-f', 'bv*[height<=480]+ba/b[height<=480]'] },
  { g: 'Video', id: 'small', n: 'Smallest file', d: 'Sorts by size and bitrate, ascending.', a: ['-S', '+size,+br'] },
  { g: 'Audio', id: 'mp3', n: 'MP3', d: 'Extract audio as MP3 at best quality.', a: ['-x', '--audio-format', 'mp3', '--audio-quality', '0'] },
  { g: 'Audio', id: 'm4a', n: 'M4A (AAC)', d: 'Extract audio as M4A.', a: ['-x', '--audio-format', 'm4a', '--audio-quality', '0'] },
  { g: 'Audio', id: 'opus', n: 'Opus', d: 'Extract audio as Opus. Best quality per size.', a: ['-x', '--audio-format', 'opus'] },
  { g: 'Audio', id: 'flac', n: 'FLAC', d: 'Lossless container from the best source.', a: ['-x', '--audio-format', 'flac'] },
  { g: 'Audio', id: 'wav', n: 'WAV', d: 'Uncompressed audio.', a: ['-x', '--audio-format', 'wav'] },
  { g: 'Audio', id: 'orig', n: 'Original audio', d: 'Keeps the source audio stream, no conversion.', a: ['-f', 'ba', '-x'] },
  { g: 'Playlist', id: 'pl', n: 'Whole playlist', d: 'Best quality for every item.', a: ['--yes-playlist', '-f', 'bv*+ba/b'], pl: true },
  { g: 'Playlist', id: 'pl10', n: 'First 10 items', d: 'Only items 1 to 10.', a: ['--yes-playlist', '--playlist-items', '1:10', '-f', 'bv*+ba/b'], pl: true },
  { g: 'Playlist', id: 'plrev', n: 'Reverse order', d: 'Downloads from the last item to the first.', a: ['--yes-playlist', '--playlist-reverse', '-f', 'bv*+ba/b'], pl: true },
  { g: 'Playlist', id: 'plmp3', n: 'Playlist as MP3', d: 'Every item extracted as MP3.', a: ['--yes-playlist', '-x', '--audio-format', 'mp3', '--audio-quality', '0'], pl: true },
  { g: 'Playlist', id: 'plarc', n: 'Resumable archive', d: 'Remembers finished items in archive.txt and skips them next run.', a: ['--yes-playlist', '--download-archive', 'archive.txt', '-f', 'bv*+ba/b'], pl: true },
  { g: 'Extras', id: 'subs', n: 'Subtitles only', d: 'English and auto captions as SRT, no video.', a: ['--skip-download', '--write-subs', '--write-auto-subs', '--sub-langs', 'en.*', '--convert-subs', 'srt'] },
  { g: 'Extras', id: 'thumb', n: 'Thumbnail only', d: 'Saves the thumbnail as JPG.', a: ['--skip-download', '--write-thumbnail', '--convert-thumbnails', 'jpg'] },
  { g: 'Extras', id: 'info', n: 'Metadata JSON', d: 'Writes the info JSON, no video.', a: ['--skip-download', '--write-info-json'] },
  { g: 'Extras', id: 'fmts', n: 'List formats', d: 'Shows every available format.', a: ['-F'] },
  { g: 'Extras', id: 'title', n: 'Print title and ID', d: 'Prints details without downloading.', a: ['--skip-download', '--print', '%(title)s [%(id)s]'] },
  { g: 'Extras', id: 'live', n: 'Live from start', d: 'Records a live stream from its beginning.', a: ['--live-from-start', '-f', 'bv*+ba/b'] }
];

const FLAGS = [
  { id: 'thumb', n: 'Embed thumbnail', a: ['--embed-thumbnail'] },
  { id: 'meta', n: 'Embed metadata', a: ['--embed-metadata'] },
  { id: 'chap', n: 'Embed chapters', a: ['--embed-chapters'] },
  { id: 'subs', n: 'Embed subtitles', a: ['--embed-subs', '--sub-langs', 'en.*'] },
  { id: 'sb', n: 'SponsorBlock cut', a: ['--sponsorblock-remove', 'sponsor,selfpromo'] },
  { id: 'noplay', n: 'No playlist', a: ['--no-playlist'] },
  { id: 'restrict', n: 'Safe filenames', a: ['--restrict-filenames'] },
  { id: 'nover', n: 'Skip existing', a: ['--no-overwrites'] },
  { id: 'desc', n: 'Save description', a: ['--write-description'] },
  { id: 'ignore', n: 'Ignore errors', a: ['--ignore-errors'] },
  { id: 'mtime', n: 'Keep upload date', a: ['--no-mtime'] , inv: true },
  { id: 'frag', n: '4 fragments at once', a: ['-N', '4'] },
  { id: 'aria', n: 'Use aria2c', a: ['--downloader', 'aria2c'] }
].filter(f => !f.inv);

const TEMPLATES = [
  ['%(title)s [%(id)s].%(ext)s', 'Title [ID]'],
  ['%(title)s.%(ext)s', 'Title'],
  ['%(uploader)s - %(title)s.%(ext)s', 'Uploader - Title'],
  ['%(upload_date)s - %(title)s.%(ext)s', 'Date - Title'],
  ['%(playlist_index)03d - %(title)s.%(ext)s', '001 - Title (playlist)'],
  ['%(playlist)s/%(playlist_index)03d - %(title)s.%(ext)s', 'Playlist folder / 001 - Title']
];

/* ---------- State ---------- */
const S = {
  rules: {}, custom: '', preset: 'best', flags: new Set(), removed: [], url: '', scale: 1,
  batchMode: false, batchTracks: [], pendingUrl: '', selectedTrackId: '', lastLookupUrl: '',
  lookupToken: 0, matchStatus: 'Upload a list and paste a YouTube link.', matchState: 'idle',
  matchSuggestions: [], csvDraft: null, lookupTitle: '', keepMatchStatusOnClear: false
};
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('ytg:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('ytg:' + k, JSON.stringify(v)); } catch {} }
};
const resetRules = () => RULES.forEach(r => S.rules[r.id] = r.def);
resetRules();
Object.assign(S.rules, store.get('rules') || {});
S.custom = store.get('custom') || '';
S.scale = store.get('scale') || 1;
S.flags = new Set(store.get('flags') || []);
S.preset = store.get('preset') || 'best';
S.batchMode = store.get('batchMode') || false;
S.batchTracks = Array.isArray(store.get('batchTracks')) ? store.get('batchTracks') : [];
S.selectedTrackId = S.batchTracks.find(t => !t.url)?.id || S.batchTracks[0]?.id || '';

const curPreset = () => PRESETS.find(p => p.id === S.preset) || PRESETS[0];

/* ---------- Cleanup ---------- */
const YT_HOSTS = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/;

function extractId(u) {
  const parts = u.pathname.split('/').filter(Boolean);
  if (u.hostname.endsWith('youtu.be')) return parts[0] || null;
  if (['shorts', 'embed', 'live', 'v'].includes(parts[0])) return parts[1] || null;
  return u.searchParams.get('v');
}

function cleanLink(raw) {
  raw = raw.trim();
  if (!raw) return { state: 'empty' };
  if (!/^https?:\/\//i.test(raw)) raw = 'https://' + raw;
  let u;
  try { u = new URL(raw); } catch { return { state: 'bad', msg: 'That is not a valid link. Check for missing characters.' }; }
  if (!YT_HOSTS.test(u.hostname)) return { state: 'bad', msg: 'This is not a YouTube link. Paste a youtube.com or youtu.be link.' };

  const removed = [];
  const keepList = !S.batchMode && S.rules.keepList && curPreset().pl;
  const id = extractId(u);
  let out = u;
  if (S.rules.normalize && id) {
    out = new URL('https://www.youtube.com/watch');
    out.searchParams.set('v', id);
    u.searchParams.forEach((val, k) => { if (k !== 'v') out.searchParams.append(k, val); });
  } else if (S.rules.normalize && u.hostname !== 'www.youtube.com' && u.hostname.endsWith('youtube.com')) {
    u.hostname = 'www.youtube.com';
  }
  const custom = S.custom.split(',').map(s => s.trim()).filter(Boolean);
  const active = RULES.filter(r => S.rules[r.id] && !r.meta && r.id !== 'normalize' && r.id !== 'onlyV');
  for (const k of [...new Set([...out.searchParams.keys()])]) {
    if (k === 'v') continue;
    if (k === 'list' && keepList) continue;
    const hit = active.some(r => (r.params && r.params.includes(k)) || (r.test && r.test(k))) || custom.includes(k);
    if (hit) { out.searchParams.delete(k); removed.push(k + '='); }
  }
  if (S.rules.onlyV) {
    for (const k of [...new Set([...out.searchParams.keys()])]) {
      if (k === 'v' || (k === 'list' && keepList)) continue;
      out.searchParams.delete(k);
      if (!removed.includes(k + '=')) removed.push(k + '=');
    }
  }
  if (!id && !out.searchParams.get('list') && !/^\/(@|channel|c|user)/.test(out.pathname))
    return { state: 'bad', msg: 'No video ID found in this link.' };
  return { state: 'ok', url: out.toString(), removed };
}

/* ---------- Command ---------- */
const win = () => $('optWin').checked;
function q(s, force) {
  if (!force && /^[\w@%+=:,./~-]+$/.test(s)) return s;
  return win() ? '"' + s.replace(/"/g, '\\"') + '"' : "'" + s.replace(/'/g, "'\\''") + "'";
}

function buildGroups() {
  const g = [['yt-dlp']];
  const p = curPreset();
  // split args into [flag, value?] groups
  const pushArgs = args => {
    for (let i = 0; i < args.length; i++) {
      if (args[i + 1] !== undefined && !args[i + 1].startsWith('-') && args[i].startsWith('-')) { g.push([args[i], args[i + 1]]); i++; }
      else g.push([args[i]]);
    }
  };
  pushArgs(p.a);
  FLAGS.filter(f => S.flags.has(f.id)).forEach(f => pushArgs(f.a));
  const ck = $('cookies').value; if (ck) g.push(['--cookies-from-browser', ck]);
  const rate = $('rate').value.trim(); if (rate) g.push(['-r', rate]);
  const a = $('tStart').value.trim(), b = $('tEnd').value.trim();
  if (a || b) g.push(['--download-sections', `*${a || '0'}-${b || 'inf'}`]);
  const dir = $('outDir').value.trim(); if (dir) g.push(['-P', dir]);
  const skip = p.a.includes('--skip-download') || p.a.includes('-F') || p.a.includes('--print');
  if (!skip) g.push(['-o', $('tmpl').value]);
  const extra = $('extra').value.trim(); if (extra) g.push([extra]);
  g.push([S.url ? S.url : 'URL']);
  return g;
}

function esc(s) { return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

function render() {
  const res = S.res || { state: 'empty' };
  const box = $('cleanBox');
  box.className = 'clean-box' + (res.state === 'ok' ? ' ok' : res.state === 'bad' ? ' bad' : '');
  $('cleanUrl').textContent = res.state === 'ok' ? res.url : res.state === 'bad' ? res.msg : 'Nothing yet. Paste a link above.';
  $('removedList').innerHTML = (res.removed || []).map(r => `<span class="tag">${esc(r)}</span>`).join('');
  S.url = res.state === 'ok' ? res.url : '';

  const groups = buildGroups();
  const multi = $('optMulti').checked;
  const sep = multi ? (win() ? ' ^\n  ' : ' \\\n  ') : ' ';
  const last = groups.length - 1;
  const html = groups.map((grp, gi) => grp.map((t, ti) => {
    const isUrl = gi === last, isBin = gi === 0;
    const txt = esc(isUrl && !S.url ? t : q(t, isUrl || (ti > 0 && /[\s%()\[\]*]/.test(t))));
    const cls = isBin ? 'c-bin' : isUrl ? (S.url ? 'c-url' : 'c-empty') : (t.startsWith('-') && ti === 0 ? 'c-flag' : '');
    return `<span class="${cls}">${txt}</span>`;
  }).join(' ')).join(sep.replace('\n', '\n'));
  $('cmdOut').innerHTML = html;
  $('copyBtn').disabled = !S.url;
  $('copyBtn').style.opacity = S.url ? '' : '.35';

  $('modeLabel').textContent = S.batchMode ? 'Batch list' : curPreset().pl ? 'Playlist' : curPreset().g === 'Audio' ? 'Audio' : 'Single video';
  $('stRules').textContent = RULES.filter(r => S.rules[r.id] && !r.meta).length;
  $('stFlags').textContent = S.flags.size;
  $('stRemoved').textContent = (res.removed || []).length;
  $('singlePanel').hidden = S.batchMode;
  $('batchPanel').hidden = !S.batchMode;
  $('batchLink').hidden = !S.batchMode;
  $('appLayout').classList.toggle('batch-open', S.batchMode);
  $('batchModeBtn').setAttribute('aria-pressed', S.batchMode);
  $('batchModeBtn').textContent = S.batchMode ? 'Single mode' : 'Batch mode';
  renderBatch();
}

/* ---------- Plain-text command for copying ---------- */
function plainCommand() {
  const sep = $('optMulti').checked ? (win() ? ' ^\n  ' : ' \\\n  ') : ' ';
  const groups = buildGroups();
  const last = groups.length - 1;
  return groups.map((grp, gi) => grp.map((t, ti) => gi === 0 ? t : q(t, gi === last || (ti > 0 && /[\s%()\[\]*]/.test(t)))).join(' ')).join(sep);
}

function batchCommand() {
  const links = S.batchTracks.map(t => t.url).filter(Boolean);
  if (!links.length) return '';
  const groups = buildGroups();
  groups[groups.length - 1] = links;
  const sep = $('optMulti').checked ? (win() ? ' ^\n  ' : ' \\\n  ') : ' ';
  const last = groups.length - 1;
  return groups.map((grp, gi) => grp.map((t, ti) => gi === 0 ? t : q(t, gi === last || (ti > 0 && /[\s%()\[\]*]/.test(t)))).join(' ')).join(sep);
}

function renderBatch() {
  const tracks = S.batchTracks;
  const linked = tracks.filter(t => t.url).length;
  $('batchSummary').textContent = tracks.length
    ? `${linked} of ${tracks.length} tracks linked${tracks.length > linked ? ` · ${tracks.length - linked} still need a URL` : ' · list complete'}`
    : 'Upload a TXT or CSV list of songs.';
  $('batchCommand').textContent = batchCommand();
  $('copyBatchBtn').disabled = linked === 0;
  $('trackSelect').innerHTML = tracks.length
    ? tracks.map(t => `<option value="${esc(String(t.id))}" ${String(t.id) === String(S.selectedTrackId) ? 'selected' : ''}>${esc([t.title, t.artist].filter(Boolean).join(' — '))}${t.url ? ' · linked' : ''}</option>`).join('')
    : '<option value="">Upload a track list first</option>';
  $('trackSelect').disabled = !tracks.length;
  $('linkTrackBtn').disabled = !S.pendingUrl || !S.selectedTrackId || !tracks.length || !!S.csvDraft;
  $('matchStatus').textContent = S.matchStatus;
  $('matchStatus').dataset.state = S.matchState;
  $('matchSuggestions').hidden = !S.matchSuggestions.length;
  $('matchSuggestions').innerHTML = S.matchSuggestions.length
    ? `<div class="suggestion-heading"><span class="attention-mark">!</span><div><b>Needs your attention</b><span>Choose the right song before adding this link.</span></div></div>
       <div class="suggestion-list">${S.matchSuggestions.map(({ track, score }) => `<button class="match-suggestion" type="button" data-suggest="${esc(String(track.id))}">
         <span class="suggestion-track"><b>${esc(track.title)}</b>${track.artist ? `<small>${esc(track.artist)}</small>` : '<small>Artist not provided</small>'}</span>
         <span class="suggestion-score">${Math.round(score * 100)}% similar</span>
         <span class="suggestion-use">Use this match →</span>
       </button>`).join('')}</div>`
    : '';
  $('trackList').innerHTML = tracks.length
    ? (() => {
        const query = normalizedTitle($('trackSearch').value);
        const filter = $('trackFilter').value;
        const visible = tracks.map((track, index) => ({ track, index })).filter(({ track }) => {
          if (filter === 'pending' && track.url) return false;
          if (filter === 'linked' && !track.url) return false;
          return !query || normalizedTitle([track.title, track.artist, track.url].filter(Boolean).join(' ')).includes(query);
        });
        $('trackResultCount').textContent = `Showing ${visible.length} of ${tracks.length} tracks`;
        return visible.length
          ? visible.map(({ track, index }) => `<div class="track-row${track.url ? ' done' : ''}">
              <span class="track-number">${index + 1}</span>
              <div class="track-details"><div class="track-title">${esc(track.title)}</div>${track.artist ? `<div class="track-artist">${esc(track.artist)}</div>` : ''}${track.url ? `<span class="track-url" title="${esc(track.url)}">${esc(track.url)}</span>` : ''}</div>
              <span class="track-status">${track.url ? '✓ LINKED' : 'NEEDS URL'}</span>
              <button class="track-select-btn" type="button" data-track="${esc(String(track.id))}">${track.url ? 'Replace URL' : 'Select for URL'}</button>
            </div>`).join('')
          : '<div class="batch-empty">No tracks match these search and filter settings.</div>';
      })()
    : '<div class="batch-empty">Upload a TXT list (one song per line) or CSV. Include separate title and artist columns to distinguish songs with the same name.</div>';
  if (!tracks.length) $('trackResultCount').textContent = '';
  renderCsvPreview();
}

function renderCsvPreview() {
  const draft = S.csvDraft;
  $('csvPreview').hidden = !draft;
  if (!draft) return;
  const titleIndex = Number($('csvTitleColumn').value);
  const mappedArtistIndex = $('csvArtistColumn').value === '' ? -1 : Number($('csvArtistColumn').value);
  const artistIndex = mappedArtistIndex === titleIndex ? -1 : mappedArtistIndex;
  const count = draft.rows.filter(row => row[titleIndex]?.trim()).length;
  const repeatedByArtist = new Map();
  if (artistIndex >= 0) draft.rows.forEach(row => {
    const title = normalizedTitle(row[titleIndex] || '');
    const artist = normalizedTitle(row[artistIndex] || '');
    if (!title || !artist) return;
    if (!repeatedByArtist.has(title)) repeatedByArtist.set(title, new Set());
    repeatedByArtist.get(title).add(artist);
  });
  const ambiguousNames = [...repeatedByArtist.values()].filter(artists => artists.size > 1).length;
  $('csvPreviewSummary').textContent = `${draft.rows.length} rows detected · ${count} tracks will be imported.${ambiguousNames ? ` ${ambiguousNames} repeated title${ambiguousNames === 1 ? ' has' : 's have'} different artists; artist matching is enabled.` : ''}`;
  $('importCsvBtn').disabled = !count;
  $('importCsvBtn').textContent = `Import ${count} track${count === 1 ? '' : 's'}`;
  $('csvPreviewHead').innerHTML = `<tr><th>Title preview</th><th>Artist preview</th></tr>`;
  $('csvPreviewRows').innerHTML = draft.rows.slice(0, 5).map(row => `<tr><td>${esc(row[titleIndex] || '')}</td><td>${esc(artistIndex < 0 ? '' : row[artistIndex] || '')}</td></tr>`).join('');
}

function parseCsv(text) {
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const delimiter = [',', ';', '\t'].map(char => ({ char, count: [...firstLine].filter(c => c === char).length }))
    .sort((a, b) => b.count - a.count)[0].char;
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && !field) quoted = true;
    else if (c === delimiter) { row.push(field.trim()); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim()); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (quoted) throw new Error('Unclosed quoted value in CSV.');
  if (field || row.length) { row.push(field.trim()); rows.push(row); }
  return rows;
}

function isTitleHeader(value) {
  return /^(video\s+)?(title|song|track|name|music)(\s*(title|name))?$/i.test(value.trim().replace(/[_-]+/g, ' '));
}

function isArtistHeader(value) {
  return /^(?:(primary|main)\s+)?(artist(?:s|\(s\))?|performer|creator|band)(\s+name(s|\(s\))?)?$/i.test(value.trim().replace(/[_-]+/g, ' '));
}

function createTrack(title, artist = '') {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title, artist, url: '' };
}

function csvDraftFromText(text) {
  const rows = parseCsv(text.replace(/^\uFEFF/, ''));
  if (!rows.length || !rows.some(row => row.some(cell => cell.trim()))) throw new Error('The CSV file contains no rows.');
  const firstRow = rows[0];
  const detectedTitle = firstRow.findIndex(isTitleHeader);
  const detectedArtist = firstRow.findIndex(isArtistHeader);
  const hasHeader = detectedTitle >= 0 || detectedArtist >= 0;
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const headers = hasHeader
    ? Array.from({ length: width }, (_, index) => firstRow[index]?.trim() || `Column ${index + 1}`)
    : Array.from({ length: width }, (_, index) => `Column ${index + 1}`);
  return {
    headers,
    rows: rows.slice(hasHeader ? 1 : 0),
    titleIndex: detectedTitle >= 0 ? detectedTitle : 0,
    artistIndex: detectedArtist >= 0 ? detectedArtist : hasHeader || width < 2 ? -1 : 1
  };
}

function showCsvPreview(draft) {
  S.csvDraft = draft;
  $('csvTitleColumn').innerHTML = draft.headers.map((name, index) => `<option value="${index}">${esc(name)}</option>`).join('');
  $('csvArtistColumn').innerHTML = `<option value="">No artist column</option>${draft.headers.map((name, index) => `<option value="${index}">${esc(name)}</option>`).join('')}`;
  $('csvTitleColumn').value = String(draft.titleIndex);
  $('csvArtistColumn').value = draft.artistIndex < 0 ? '' : String(draft.artistIndex);
  renderBatch();
}

function importCsvDraft() {
  const draft = S.csvDraft;
  if (!draft) return;
  const titleIndex = Number($('csvTitleColumn').value);
  const mappedArtistIndex = $('csvArtistColumn').value === '' ? -1 : Number($('csvArtistColumn').value);
  const artistIndex = mappedArtistIndex === titleIndex ? -1 : mappedArtistIndex;
  const tracks = draft.rows.map(row => {
    const title = row[titleIndex]?.trim();
    return title ? createTrack(title, artistIndex < 0 ? '' : row[artistIndex]?.trim() || '') : null;
  }).filter(Boolean);
  if (!tracks.length) {
    S.matchState = 'attention';
    S.matchStatus = 'No song titles were found in the selected column. Choose another column.';
    renderBatch();
    return;
  }
  S.batchTracks = tracks;
  S.selectedTrackId = tracks[0].id;
  $('trackSearch').value = '';
  $('trackFilter').value = 'all';
  S.csvDraft = null;
  S.lastLookupUrl = '';
  S.matchState = 'success';
  S.matchStatus = `Imported ${tracks.length} tracks. Paste a YouTube link to match by title and artist.`;
  saveTracks();
  if (S.batchMode) scheduleBatchMatch(S.res || { state: 'empty' });
}

function cancelCsvPreview() {
  S.csvDraft = null;
  $('trackFile').value = '';
  S.matchState = 'idle';
  S.matchStatus = 'CSV import cancelled; your current track list is unchanged.';
  renderBatch();
  if (S.batchMode && S.res?.state === 'ok') scheduleBatchMatch(S.res);
}

function normalizedTitle(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[\u200B-\u200D\uFEFF]/g, '')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function titleTokens(value) {
  const skip = new Set(['official', 'video', 'audio', 'lyrics', 'lyric', 'music', 'topic', 'visualizer', 'remastered', 'hd', '4k', 'the', 'a', 'an', 'and', 'of', 'with', 'feat', 'featuring', 'vs']);
  return normalizedTitle(value).split(/\s+/).filter(token => token && !skip.has(token));
}

function hasArtistCollision(track) {
  const title = normalizedTitle(track.title);
  const artists = new Set(S.batchTracks.filter(other => normalizedTitle(other.title) === title).map(other => normalizedTitle(other.artist || '')));
  return artists.size > 1;
}

function artistCuePresent(track, videoTitle) {
  const titleWords = new Set(titleTokens(track.title));
  const artistWords = titleTokens(track.artist || '').filter(token => !titleWords.has(token));
  const videoWords = new Set(titleTokens(videoTitle));
  return artistWords.some(token => videoWords.has(token));
}

function bestTrackMatch(title) {
  const scored = rankTrackMatches(title);
  if (!scored.length || scored[0].score < 0.62) return null;
  if (scored[1] && scored[0].score - scored[1].score < 0.12) return null;
  if (hasArtistCollision(scored[0].track) && !artistCuePresent(scored[0].track, title)) return null;
  return scored[0].track;
}

function rankTrackMatches(title) {
  const available = S.batchTracks.filter(t => !t.url);
  const videoTokens = new Set(titleTokens(title));
  if (!videoTokens.size) return [];
  return available.map(track => {
    const trackTokens = new Set(titleTokens([track.title, track.artist].filter(Boolean).join(' ')));
    if (!trackTokens.size) return { track, score: 0 };
    const overlap = [...trackTokens].filter(token => videoTokens.has(token)).length;
    return { track, score: 2 * overlap / (trackTokens.size + videoTokens.size) };
  }).sort((a, b) => b.score - a.score);
}

function saveTracks() {
  store.set('batchTracks', S.batchTracks);
  renderBatch();
}

function linkTrack(trackId, url, title) {
  const track = S.batchTracks.find(t => String(t.id) === String(trackId));
  if (!track || !url) return;
  track.url = url;
  track.youtubeTitle = title || '';
  S.selectedTrackId = S.batchTracks.find(t => !t.url)?.id || track.id;
  S.pendingUrl = '';
  S.lastLookupUrl = '';
  S.matchSuggestions = [];
  S.matchState = 'success';
  S.keepMatchStatusOnClear = true;
  const trackName = [track.title, track.artist].filter(Boolean).join(' — ');
  S.matchStatus = title ? `Matched “${title}” to “${trackName}”.` : `Link assigned to “${trackName}”.`;
  saveTracks();
}

let matchTimer;
function scheduleBatchMatch(res) {
  const url = res.state === 'ok' ? res.url : '';
  if (!url) {
    S.pendingUrl = '';
    S.lastLookupUrl = '';
    S.lookupTitle = '';
    S.matchSuggestions = [];
    const keepNotice = S.keepMatchStatusOnClear;
    S.keepMatchStatusOnClear = false;
    S.matchState = keepNotice ? 'success' : 'idle';
    if (!keepNotice) S.matchStatus = S.batchTracks.length
      ? 'Paste a YouTube URL to find a track.'
      : 'Upload a list and paste a YouTube link.';
    S.lookupToken++;
    renderBatch();
    return;
  }
  S.pendingUrl = url;
  if (S.lastLookupUrl === url || !S.batchTracks.length) {
    if (!S.batchTracks.length) {
      S.matchState = 'attention';
      S.matchStatus = 'Upload a track list before assigning this link.';
    }
    renderBatch();
    return;
  }
  S.lastLookupUrl = url;
  const token = ++S.lookupToken;
  S.matchSuggestions = [];
  S.matchState = 'checking';
  S.matchStatus = 'Checking the YouTube title for a likely match…';
  renderBatch();
  clearTimeout(matchTimer);
  matchTimer = setTimeout(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`, { signal: controller.signal });
      if (!response.ok) throw new Error(`YouTube title lookup returned ${response.status}.`);
      const data = await response.json();
      if (token !== S.lookupToken || url !== S.pendingUrl) return;
      S.lookupTitle = data.title || '';
      const match = bestTrackMatch(data.title || '');
      if (match) {
        S.selectedTrackId = match.id;
        linkTrack(match.id, url, data.title);
        $('urlIn').value = '';
        recompute();
      } else {
        S.matchSuggestions = rankTrackMatches(data.title || '').filter(candidate => candidate.score >= 0.18).slice(0, 4);
        S.matchState = 'attention';
        const needsArtistCheck = S.matchSuggestions.some(({ track }) => hasArtistCollision(track) && !artistCuePresent(track, data.title || ''));
        S.matchStatus = data.title
          ? needsArtistCheck
            ? 'This title appears under different artists, but YouTube did not identify one clearly. Check the artist before linking.'
            : S.matchSuggestions.length
            ? `YouTube title: “${data.title}”. Review the suggestions, or choose a track manually.`
            : `YouTube title: “${data.title}”. No likely title match—choose a track manually.`
          : 'Could not read the YouTube title. Choose the correct track manually.';
        renderBatch();
      }
    } catch {
      if (token !== S.lookupToken || url !== S.pendingUrl) return;
      S.lookupTitle = '';
      S.matchSuggestions = [];
      S.matchState = 'attention';
      S.matchStatus = 'Title lookup failed (network, CORS, or unavailable video). Choose the correct track manually.';
      renderBatch();
    } finally {
      clearTimeout(timeout);
    }
  }, 350);
}

/* ---------- UI build ---------- */
function buildUI() {
  $('flagChips').innerHTML = FLAGS.map(f => `<button class="chip${S.flags.has(f.id) ? ' on' : ''}" data-f="${f.id}" aria-pressed="${S.flags.has(f.id)}">${f.n}</button>`).join('');
  $('tmpl').innerHTML = TEMPLATES.map(t => `<option value="${esc(t[0])}">${t[1]}</option>`).join('');
  $('ruleList').innerHTML = RULES.map(r => `<div class="rule"><div><div class="rule-name">${r.name}</div><div class="rule-desc">${r.desc}</div></div>
    <label class="toggle"><input type="checkbox" data-r="${r.id}" ${S.rules[r.id] ? 'checked' : ''} aria-label="${r.name}" /><span class="sw"></span></label></div>`).join('');
  $('customParams').value = S.custom;
  renderPresets();
  setScale(S.scale);
}

function renderPresets() {
  const f = $('presetSearch').value.toLowerCase().trim();
  let html = '', lastG = '';
  PRESETS.filter(p => !f || (p.n + p.d + p.g).toLowerCase().includes(f)).forEach(p => {
    if (p.g !== lastG) { html += `<div class="group-title">${p.g}</div>`; lastG = p.g; }
    html += `<button class="preset${p.id === S.preset ? ' sel' : ''}" data-p="${p.id}"><b>${p.n}</b><span>${p.d}</span></button>`;
  });
  $('presetList').innerHTML = html || '<p class="hint">No presets match that filter.</p>';
}

function recompute() {
  S.res = cleanLink($('urlIn').value);
  render();
  if (S.batchMode) scheduleBatchMatch(S.res);
}

function setScale(v) {
  S.scale = +v; store.set('scale', S.scale);
  document.documentElement.style.setProperty('--font-scale', S.scale);
  $('fontScale').value = S.scale; $('fontVal').textContent = Math.round(S.scale * 100) + '%';
}

function toggleSettings(open) {
  const l = $('appLayout');
  const next = open === undefined ? !l.classList.contains('settings-open') : open;
  l.classList.toggle('settings-open', next);
  $('settingsBtn').setAttribute('aria-expanded', next);
}

/* ---------- Events ---------- */
$('urlIn').addEventListener('input', recompute);
$('urlIn').addEventListener('paste', () => setTimeout(recompute, 0));
$('batchModeBtn').onclick = () => {
  S.batchMode = !S.batchMode;
  store.set('batchMode', S.batchMode);
  if (S.batchMode && S.res?.state === 'ok') S.lastLookupUrl = '';
  if (!S.batchMode) {
    S.lookupToken++;
    S.pendingUrl = '';
    S.lastLookupUrl = '';
    clearTimeout(matchTimer);
  }
  render();
  if (S.batchMode) scheduleBatchMatch(S.res || { state: 'empty' });
};
$('trackFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  S.lookupToken++;
  clearTimeout(matchTimer);
  S.lastLookupUrl = '';
  S.matchSuggestions = [];
  try {
    const text = await file.text();
    if (/\.csv$/i.test(file.name)) {
      showCsvPreview(csvDraftFromText(text));
      S.matchState = 'success';
      S.matchStatus = 'Review the CSV columns and preview before importing.';
      renderBatch();
    } else {
      const tracks = text.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(title => createTrack(title));
      S.batchTracks = tracks;
      S.selectedTrackId = tracks[0]?.id || '';
      $('trackSearch').value = '';
      $('trackFilter').value = 'all';
      S.csvDraft = null;
      S.matchState = tracks.length ? 'success' : 'attention';
      S.matchStatus = tracks.length ? `Loaded ${tracks.length} tracks from ${file.name}.` : 'No track names found in that TXT file.';
      saveTracks();
      if (S.batchMode) scheduleBatchMatch(S.res || { state: 'empty' });
    }
  } catch {
    S.csvDraft = null;
    S.matchState = 'attention';
    S.matchStatus = 'Could not read that file. Check that it is a valid TXT or CSV file.';
    renderBatch();
  }
  e.target.value = '';
});
$('csvTitleColumn').addEventListener('change', () => {
  if ($('csvArtistColumn').value === $('csvTitleColumn').value) $('csvArtistColumn').value = '';
  renderCsvPreview();
});
$('csvArtistColumn').addEventListener('change', renderCsvPreview);
$('importCsvBtn').onclick = importCsvDraft;
$('cancelCsvPreview').onclick = cancelCsvPreview;
$('cancelCsvImport').onclick = cancelCsvPreview;
$('trackSearch').addEventListener('input', renderBatch);
$('trackFilter').addEventListener('change', renderBatch);
$('trackSelect').addEventListener('change', e => {
  S.selectedTrackId = e.target.value;
  renderBatch();
});
$('linkTrackBtn').onclick = () => {
  if (!S.pendingUrl) return;
  linkTrack(S.selectedTrackId, S.pendingUrl, '');
  $('urlIn').value = '';
  recompute();
};
$('trackList').onclick = e => {
  const button = e.target.closest('[data-track]');
  if (!button) return;
  S.selectedTrackId = button.dataset.track;
  $('trackSelect').value = S.selectedTrackId;
  if (S.pendingUrl) {
    const track = S.batchTracks.find(t => String(t.id) === String(S.selectedTrackId));
    S.matchStatus = `Selected “${[track?.title, track?.artist].filter(Boolean).join(' — ') || 'track'}”. Assign the pasted link when ready.`;
  }
  renderBatch();
  $('urlIn').focus();
};
$('matchSuggestions').onclick = e => {
  const button = e.target.closest('[data-suggest]');
  if (!button || !S.pendingUrl) return;
  linkTrack(button.dataset.suggest, S.pendingUrl, S.lookupTitle || '');
  S.lookupTitle = '';
  $('urlIn').value = '';
  recompute();
};
$('clearListBtn').onclick = () => {
  S.batchTracks = [];
  S.selectedTrackId = '';
  S.pendingUrl = '';
  S.lastLookupUrl = '';
  S.lookupToken++;
  S.matchSuggestions = [];
  S.lookupTitle = '';
  S.matchState = S.res?.state === 'ok' ? 'attention' : 'idle';
  S.matchStatus = S.res?.state === 'ok' ? 'Upload a track list before assigning this link.' : 'Upload a list and paste a YouTube link.';
  saveTracks();
};
$('copyBatchBtn').onclick = async () => {
  const button = $('copyBatchBtn');
  try {
    await navigator.clipboard.writeText(batchCommand());
    button.textContent = 'Copied batch command';
    button.classList.add('done');
  } catch {
    S.matchStatus = 'Clipboard access was blocked. Select and copy the command shown above.';
    renderBatch();
  }
  setTimeout(() => { button.textContent = 'Copy command for linked tracks'; button.classList.remove('done'); }, 1600);
};
$('clearBtn').onclick = () => { $('urlIn').value = ''; recompute(); $('urlIn').focus(); };
$('pasteBtn').onclick = async () => {
  try { $('urlIn').value = await navigator.clipboard.readText(); recompute(); }
  catch { $('cleanUrl').textContent = 'The browser blocked clipboard access. Paste with Ctrl+V instead.'; }
};
$('flagChips').onclick = e => {
  const b = e.target.closest('[data-f]'); if (!b) return;
  const id = b.dataset.f; S.flags.has(id) ? S.flags.delete(id) : S.flags.add(id);
  b.classList.toggle('on', S.flags.has(id)); b.setAttribute('aria-pressed', S.flags.has(id));
  store.set('flags', [...S.flags]); render();
};
$('presetList').onclick = e => {
  const b = e.target.closest('[data-p]'); if (!b) return;
  S.preset = b.dataset.p; store.set('preset', S.preset); renderPresets(); recompute();
};
$('presetSearch').addEventListener('input', renderPresets);
['outDir', 'tmpl', 'cookies', 'rate', 'tStart', 'tEnd', 'extra', 'optMulti', 'optWin'].forEach(id => {
  $(id).addEventListener('input', render); $(id).addEventListener('change', render);
});
$('ruleList').addEventListener('change', e => {
  const id = e.target.dataset.r; if (!id) return;
  S.rules[id] = e.target.checked; store.set('rules', S.rules); recompute();
});
$('customParams').addEventListener('input', e => { S.custom = e.target.value; store.set('custom', S.custom); recompute(); });
$('resetRules').onclick = () => { resetRules(); store.set('rules', S.rules); S.custom = ''; store.set('custom', ''); buildUI(); recompute(); };
$('fontScale').addEventListener('input', e => setScale(e.target.value));
$('settingsBtn').onclick = () => toggleSettings();
$('closeSettings').onclick = () => toggleSettings(false);
$('copyBtn').onclick = async () => {
  if (!S.url) return;
  const b = $('copyBtn');
  try { await navigator.clipboard.writeText(plainCommand()); b.textContent = 'Copied'; b.classList.add('done'); }
  catch { b.textContent = 'Copy blocked. Select the text manually.'; }
  setTimeout(() => { b.textContent = 'Copy command'; b.classList.remove('done'); }, 1400);
};
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox' && document.activeElement.type !== 'range';
  if (e.key === 'Escape') toggleSettings(false);
  else if ((e.key === 't' || e.key === 'T') && !typing && !e.ctrlKey && !e.metaKey) toggleSettings();
});

buildUI();
recompute();

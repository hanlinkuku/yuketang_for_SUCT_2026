// ==UserScript==
// @name         续听 · 雨课堂学习空间
// @namespace    local.ykt.continuous
// @version      2.0.0
// @description  按目录顺序连播未完成的视频，可预览下一节，随时暂停。
// @match        https://*.yuketang.cn/ai-workspace/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  // 与站点结构有关的选择器集中在此处。
  const read = (node, selector) => node.querySelector(selector)?.textContent.trim() || '';
  function catalog() {
    const entries = Array.from(document.querySelectorAll('.leaf-item'), row => ({
      title: read(row, '.leaf-item-title'),
      button: row.querySelector('.leaf-item-title'),
      active: row.classList.contains('is-active'),
      complete: !!row.querySelector('.icon-yuanquangou-mianzhuang'),
      video: read(row, '.leaf-item-tag') === '视频',
      locked: row.matches('[aria-disabled="true"], .is-locked, .is-disabled') ||
        /未解锁|已锁定/.test(row.innerText)
    }));
    const index = entries.findIndex(entry => entry.active);
    const next = entries.slice(index + 1).find(entry =>
      entry.video && entry.title && !entry.complete && !entry.locked);
    return { current: entries[index], next };
  }

  const dock = document.body.appendChild(document.createElement('aside'));
  dock.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:2147483646';
  const root = dock.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      article{width:min(304px,85vw);background:#fffdf6;color:#203731;border:1px solid #deded1;
        font:14px/1.55 system-ui,sans-serif;border-radius:18px;box-shadow:0 8px 32px #182c2426;overflow:hidden}
      header,footer{display:flex;align-items:center;gap:8px;padding:12px 16px}
      b{font-size:16px;letter-spacing:2px}
      output{margin-left:auto;font-size:12px}
      main{padding:0 16px}
      strong,small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      small{color:#576961;margin-top:6px}
      progress{width:100%;height:6px;accent-color:#167354}
      button,select{font:inherit;cursor:pointer;border:0;border-radius:9px;background:#eeeede;color:inherit;padding:6px 9px}
      #toggle{background:#165743;color:white;flex:1}
      button:focus-visible,select:focus-visible{outline:2px solid #cc612c}
      article.mini{width:auto}.mini main,.mini footer{display:none}
    </style>
    <article>
      <header><b>续听</b><output role="status">就绪</output><button id="fold" aria-label="展开或收起" aria-expanded="true">−</button></header>
      <main><strong></strong><progress max="1" value="0"></progress><small></small></main>
      <footer><button id="toggle">开始</button><button id="end">停止</button>
        <select aria-label="播放速度">${[1,1.25,1.5,1.75,2].map(x => '<option value="'+x+'">'+x+'×</option>').join('')}</select>
        <button id="sound" aria-pressed="true">静音</button>
      </footer>
    </article>`;
  const ui = selector => root.querySelector(selector);
  let running = false, muted = true, media = null, pending = null, generation = 0;
  let route = '', deadline = 0, attempting = false, retries = 0;
  const clock = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');

  function stop(message, pause = true) {
    running = false;
    generation++;
    pending = null;
    attempting = false;
    if (pause) media?.pause();
    media = null;
    ui('output').textContent = message;
    ui('#toggle').textContent = '开始';
  }

  function advance() {
    const { current, next } = catalog();
    if (!current?.video) return stop('请检查目录');
    if (!next) return stop('当前目录已播完');
    pending = { title: next.title, old: media, source: media?.currentSrc, path: location.pathname };
    media = null;
    deadline = Date.now() + 25000;
    ui('output').textContent = '切换中';
    next.button.click();
  }

  function update() {
    const path = location.pathname;
    dock.hidden = !/^\/ai-workspace\/lms-graph\/[^/]+\/video\//.test(path);
    if (route !== path) {
      if (running && !pending) stop('页面已切换', false);
      route = path;
    }
    if (dock.hidden) return;
    const { current, next } = catalog();
    const video = document.querySelector('video.xt_video_player') || document.querySelector('video');
    ui('strong').textContent = current?.title || '请展开目录';
    ui('small').textContent = '下一节 · ' + (next?.title || '暂无');
    ui('progress').value = video?.duration ? video.currentTime / video.duration : 0;
    if (!running) return;
    if (!video || !current?.video || pending) {
      if (Date.now() > deadline) return stop('加载超时，请检查目录');
      if (!video || !current?.video) return;
      if (pending && (current.title !== pending.title || video.ended ||
          (video === pending.old && video.currentSrc === pending.source && path === pending.path))) return;
      pending = null;
    }
    if (media !== video) {
      if (current.complete) return advance();
      if (current.locked) return stop('视频尚未解锁');
      generation++;
      attempting = false;
      media = video;
      retries = 0;
      video.muted = muted;
      video.playbackRate = Number(ui('select').value);
    }
    if (video.error) return stop('加载失败');
    if (video.ended) return advance();
    if (video.paused && !attempting && !video.seeking) {
      const dialogs = document.querySelectorAll('[role="dialog"],.el-dialog,.question-box,.quiz-container');
      if ([...dialogs].some(d => d.getClientRects().length && /答题|提交|验证|选择题/.test(d.innerText)))
        return stop('请完成互动');
      if (++retries > 3) return stop('请检查播放器');
      attempting = true;
      const ticket = generation;
      video.play().catch(() => {
        if (generation === ticket && media === video) stop('请先手动播放');
      }).finally(() => { if (generation === ticket) attempting = false; });
    }
    ui('output').textContent = video.paused ? '准备播放' :
      clock(video.currentTime) + ' / ' + (video.duration ? clock(video.duration) : '—');
  }

  ui('#toggle').onclick = () => {
    if (running) return stop('已暂停');
    running = true;
    deadline = Date.now() + 25000;
    ui('#toggle').textContent = '暂停';
    update();
  };
  ui('#end').onclick = () => stop('已停止');
  ui('#fold').onclick = () => {
    const folded = ui('article').classList.toggle('mini');
    ui('#fold').textContent = folded ? '+' : '−';
    ui('#fold').setAttribute('aria-expanded', String(!folded));
  };
  ui('select').onchange = event => {
    if (media) media.playbackRate = Number(event.target.value);
  };
  ui('#sound').onclick = () => {
    muted = !muted;
    if (media) media.muted = muted;
    ui('#sound').textContent = muted ? '静音' : '有声';
    ui('#sound').setAttribute('aria-pressed', String(muted));
  };
  update();
  setInterval(update, 1000);
})();

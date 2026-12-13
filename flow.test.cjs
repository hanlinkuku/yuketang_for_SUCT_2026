const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
let active = 0, tick, clicks = 0;
const controls = {};
const root = { querySelector: key => controls[key] ??= { value: '1' } };
const location = { pathname: '/ai-workspace/lms-graph/1/video/0' };
function player() {
  return { paused: true, currentTime: 0, duration: 10,
    async play() { this.paused = false; }, pause() { this.paused = true; } };
}
let video = player();
const rows = ['视频','视频','讨论','视频','视频','考试','视频'].map((kind, i) => ({
  classList: { contains: () => active === i },
  matches: () => i === 3,
  querySelector(key) {
    if (key === '.leaf-item-tag') return { textContent: kind };
    if (key === '.leaf-item-title') return {
      textContent: 'lesson ' + i,
      click() {
        clicks++;
        active = i;
        location.pathname = '/ai-workspace/lms-graph/1/video/' + i;
        video = player();
      }
    };
    return i === 0;
  }
}));
const document = {
  body: { appendChild: node => node },
  createElement: () => ({style:{}, attachShadow: () => root}),
  querySelector: () => video,
  querySelectorAll: q => q === '.leaf-item' ? rows : []
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'./长江雨课堂刷课for_SCUT.user.js'),'utf8'),
  { document, location, setInterval: fn => { tick = fn; } });
controls['#toggle'].onclick();
assert.equal(active, 1);
tick();
assert.equal(video.paused, false);
assert.equal(video.muted, true);
assert.equal(controls.small.textContent, '下一节 · lesson 4');
video.ended = true;
tick(); tick();
assert.equal(active, 4);
assert.equal(video.paused, false);
assert.equal(clicks, 2);
controls['#toggle'].onclick();
assert.ok(video.paused);
tick();
assert.ok(video.paused);
controls['#toggle'].onclick();
assert.ok(!video.paused);
video.ended = true;
tick(); tick();
assert.equal(active, 6);
video.ended = true;
tick();
assert.equal(controls.output.textContent, '当前目录已播完');
console.log('PASS: completed, discussion, locked, exam, autoplay, pause, resume, end');

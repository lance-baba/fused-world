// Optional acceptance tool. Observe frame cadence without changing the scene.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const panel = byId('panel'), canvas = byId('gl');
  if (!panel || !canvas || byId('phone-test')) return;
  const block = document.createElement('section');
  block.innerHTML = `
    <button type="button" id="phone-test" class="on" style="display:block;width:100%;min-height:44px;margin:6px 0;font-size:14px">测试 15 秒</button>
    <div id="phone-status" role="status" style="font-size:12px;color:#c1d5e2;line-height:1.55">测量期间会收起面板，请保持前台。结束后自动显示结果。</div>
    <output id="phone-result" style="display:block;white-space:pre-line;font-size:13px;color:#b8f4e0;line-height:1.6;margin:4px 0 10px;font-variant-numeric:tabular-nums"></output>`;
  byId('panelhead').after(block);
  const button = byId('phone-test'), note = byId('phone-status'), result = byId('phone-result');
  const badge = document.createElement('button');
  badge.type = 'button';
  badge.style.cssText = 'position:fixed;z-index:22;bottom:max(12px,env(safe-area-inset-bottom));right:10px;border:1px solid #ffffff50;border-radius:9px;padding:0 12px;height:44px;background:#0b1929dc;color:white;font:13px system-ui;font-variant-numeric:tabular-nums';
  badge.hidden = true;
  document.body.appendChild(badge);

  function getView() {
    const name = typeof FW !== 'undefined' && FW.view;
    const entry = Array.from(panel.querySelectorAll('[data-view],[data-visit]'))
      .find(el => (el.dataset.view || el.dataset.visit) === name);
    return entry ? entry.textContent : '当前视角';
  }
  const resolution = () => canvas.width + ' × ' + canvas.height;
  let test;
  function stop(reason) {
    if (!test) return;
    cancelAnimationFrame(test.frame);
    if (!reason) {
      const {times, view, first, last, pixels} = test;
      times.sort((a,b) => a-b);
      const p95 = times[Math.ceil(times.length*.95)-1];
      const fps = times.length*1000/(last-first);
      note.textContent = (window.__fw.renderer.isWebGPU?'WebGPU':'WebGL2')+' · ' + view + ' · ' + test.conditions;
      result.textContent = '平均 ' + fps.toFixed(1) + ' FPS · P95 ' + p95.toFixed(1) +
        ' ms\n起始像素 ' + pixels + '\n结束像素 ' + resolution() +
        '\n' + times.length + ' 帧 · ' + ((last-first)/1000).toFixed(2) + ' 秒';
    } else {
      note.textContent = reason + (result.textContent ? '。保留上次结果。' : '。请重新测试。');
    }
    test = null;
    badge.hidden = true;
    button.textContent = '测试 15 秒';
    if (panel.classList.contains('collapsed')) byId('paneltab').click();
    panel.scrollTop = 0;
  }
  function tick(now) {
    if (!test) return;
    if (document.hidden) return stop('页面进入后台，已取消');
    if (byId('gpuChoice').open) return stop('切换提示已打开，已取消本次测试');
    // A busy GPU can skip RAF callbacks. Only count new scene submissions.
    const submitted = window.__fw.stats.submitted;
    if (submitted === test.submitted) {
      test.frame = requestAnimationFrame(tick);
      return;
    }
    test.submitted = submitted;
    if (test.first == null) test.first = now;
    else test.times.push(now-test.last);
    test.last = now;
    const left = Math.ceil((15000-(now-test.first))/1000);
    if (left <= 0) return stop();
    if (left !== test.left) {
      test.left = left;
      badge.textContent = '剩余 ' + left + ' 秒 · 取消';
    }
    test.frame = requestAnimationFrame(tick);
  }
  button.onclick = () => {
    if (test) return stop('已取消本次测试');
    if (!window.__fusedReady || document.hidden) return;
    const conditions = [panel.querySelector('[data-sea].on')?.textContent, panel.querySelector('[data-weather].on')?.textContent,
      byId('withLife').checked ? '海岸扩展' : '原景',
      byId('withLand').checked && '内陆', byId('withTown').checked && '村港', byId('withSea').checked && '外岛'].filter(Boolean).join(' / ');
    test = {times: [], view: getView(), pixels: resolution(), conditions};
    note.textContent = '正在测量帧间隔…';
    button.textContent = '取消测试';
    byId('panelhide').click();
    badge.textContent = '剩余 15 秒 · 取消';
    badge.hidden = false;
    test.frame = requestAnimationFrame(tick);
  };
  badge.onclick = () => stop('已取消本次测试');
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop('页面进入后台，已取消'); });
  canvas.addEventListener('webglcontextlost', () => stop('渲染中断，已取消'));
})();

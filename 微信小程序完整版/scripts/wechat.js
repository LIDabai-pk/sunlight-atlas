// 此脚本只在主页面加载，子页面通过同源父窗口调用。
(function () {
  const inWechat = /MicroMessenger/i.test(navigator.userAgent) || window.__wxjs_environment === 'miniprogram';
  let panel;
  function dismiss() {
    if (!panel) return;
    const current = panel;
    panel = null;
    if (current.open && current.close) current.close();
    current.remove();
  }
  function show(title, message, content) {
    dismiss();
    const d = panel = document.createElement('dialog');
    d.id = 'wechatSheet';
    d.style.cssText = 'box-sizing:border-box;margin:auto;max-width:94vw;width:450px;max-height:88vh;overflow:auto;padding:20px;border-radius:16px;background:white;color:#203038;box-shadow:0 6px 35px #0003';
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px';
    const h = document.createElement('strong');
    h.style.cssText = 'overflow-wrap:anywhere;font-size:16px';
    h.textContent = title;
    const close = document.createElement('button');
    close.textContent = '关闭';
    close.style.cssText = 'flex:none;color:#17604f;padding:8px 12px;background:#edf6f3;border:0;border-radius:8px';
    close.onclick = dismiss;
    head.append(h, close);
    const tip = document.createElement('p');
    tip.style.cssText = 'margin:12px 0;font-size:14px;color:#4c5e68;line-height:1.7';
    tip.textContent = message;
    d.append(head, tip, content);
    d.addEventListener('cancel', dismiss);
    document.body.appendChild(d);
    if (d.showModal) d.showModal();
    else {
      d.setAttribute('open', '');
      d.style.cssText += ';display:block;position:fixed;inset:0;z-index:1000;height:fit-content';
    }
    return tip;
  }
  function showText(title, value, tipText, label) {
    const wrap = document.createElement('div');
    const input = document.createElement('textarea');
    input.readOnly = true;
    input.value = value;
    input.setAttribute('aria-label', title);
    input.style.cssText = 'box-sizing:border-box;width:100%;height:' + (label==='复制链接'?'110px':'35vh') + ';font:14px/1.6 monospace;user-select:text;-webkit-user-select:text;padding:10px;border:1px solid #d9e0e2;border-radius:8px';
    const btn = document.createElement('button');
    btn.style.cssText = 'width:100%;padding:12px;background:#185647;color:white;border:0;border-radius:9px;margin:10px 0 0;font-size:15px';
    btn.textContent = label;
    wrap.append(input, btn);
    const tip = show(title, tipText, wrap);
    btn.onclick = async () => {
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
        else {
          input.focus(); input.select();
          if (!document.execCommand('copy')) throw Error();
        }
        tip.textContent = '已复制';
      } catch {
        input.focus(); input.select();
        tip.textContent = '请长按文本框，选择全部内容后复制。';
      }
    };
  }
  window.atlasExport = (filename, data) => {
    if (!inWechat) return false;
    if (typeof data === 'string') {
      showText(filename, data, '可将下方内容复制到表格中。需要 CSV 文件时，请用电脑浏览器打开网页导出。', '复制表格内容');
    } else {
      const im = document.createElement('img');
      im.alt = filename;
      im.style.cssText = 'width:100%;max-height:58vh;object-fit:contain;-webkit-touch-callout:default;user-select:auto';
      const reader = new FileReader();
      reader.onload = () => { im.src = reader.result; };
      reader.onerror = () => { im.alt = '图片生成失败，请关闭后重试'; };
      reader.readAsDataURL(data);
      show('沙盘截图', '可长按下图尝试保存，或使用手机截屏。', im);
    }
    return true;
  };
  window.atlasBindLinks = doc => {
    if (!inWechat) return;
    doc.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || !/^https?:$/.test(a.protocol) || a.origin === location.origin) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      showText('外部参考资料', a.href, '复制资料链接后，可在浏览器中查看原始来源。', '复制链接');
    }, true);
  };
  window.atlasBindLinks(document);
  window.addEventListener('hashchange', dismiss);
})();

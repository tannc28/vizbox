/* dk-video — lightweight responsive video/YouTube/MP4 frame with clickable chapter timestamps.
   <dk-video src="https://www.youtube.com/watch?v=…" [poster="thumb.jpg"] [title="Walkthrough"]>
     <dk-chapter at="0:15">Setup</dk-chapter>
     <dk-chapter at="1:40">Demo</dk-chapter>
   </dk-video>
   Click-to-load poster for YouTube embeds (zero third-party tracker scripts until clicked); native <video> for mp4/webm. */
(() => {
  const parseTime = s => {
    const p = String(s || '0').split(':').map(Number);
    return p.reduce((acc, v) => acc * 60 + (Number.isFinite(v) ? v : 0), 0);
  };
  const ytId = url => {
    const m = String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  };

  class DkVideo extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const src = this.getAttribute('src') || '';
      const title = this.getAttribute('title') || 'Video';
      const poster = this.getAttribute('poster') || '';
      const chapters = [...this.children].filter(c => /^(DK|DOC)-CHAPTER$/.test(c.tagName)).map(c => ({
        at: c.getAttribute('at') || '0:00', sec: parseTime(c.getAttribute('at')), label: c.textContent.trim(),
      }));
      const id = ytId(src);
      const stage = document.createElement('div');
      stage.className = 'dkvid-stage';

      let seek = () => {};
      if (id) {
        const mountYt = (start = 0) => {
          stage.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&start=${start}" title="${DK.esc(title)}" allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowfullscreen></iframe>`;
        };
        const thumb = poster || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        stage.innerHTML = `<button type="button" class="dkvid-poster" aria-label="Play ${DK.esc(title)}"><img src="${DK.esc(thumb)}" alt="${DK.esc(title)}" loading="lazy"><span class="dkvid-play">${DK.icon('play')}</span></button>`;
        stage.querySelector('.dkvid-poster').addEventListener('click', () => mountYt(0));
        seek = sec => mountYt(sec);
      } else {
        const v = document.createElement('video');
        v.controls = true; v.preload = 'metadata'; v.src = src;
        if (poster) v.poster = poster;
        stage.append(v);
        seek = sec => { v.currentTime = sec; v.play().catch(() => {}); };
      }

      const parts = [stage];
      if (chapters.length) {
        const bar = document.createElement('div');
        bar.className = 'dkvid-chapters';
        bar.innerHTML = chapters.map((c, i) => `<button type="button" class="dk-btn sm" data-i="${i}"><code>${DK.esc(c.at)}</code><span>${DK.esc(c.label)}</span></button>`).join('');
        bar.addEventListener('click', e => {
          const b = e.target.closest('[data-i]');
          if (b) seek(chapters[+b.dataset.i].sec);
        });
        parts.push(bar);
      }
      this.replaceChildren(...parts);
    }
  }
  DK.define('dk-video', DkVideo, 'doc-video');
})();

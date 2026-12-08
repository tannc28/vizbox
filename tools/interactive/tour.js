/* vz-tour — a guided tour: a button that walks the reader through elements of the page, spotlighting each one.
   <vz-tour [label="Take the tour"]>
     <vz-stop for="#checkout-form" title="The form">Validated on blur.</vz-stop>
     <vz-stop for=".kpis" title="Numbers">Updated every 5 minutes.</vz-stop>
   </vz-tour>
   Each <vz-stop> points at any element by CSS selector — a mock screen, a table, a diagram, a card — and its body
   (HTML) is the note shown next to it. Next/Previous/Close, keyboard arrows and Esc work. Driven by driver.js. */
(() => {
  class VzTour extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const stops = [...this.querySelectorAll(':scope > vz-stop')].map(s => ({
        sel: s.getAttribute('for'), title: s.getAttribute('title') || '', html: s.innerHTML.trim(),
      }));
      if (!stops.length) return VZ.fail(this, 'vz-tour: needs at least one <vz-stop for="…">');
      this.innerHTML = VZ.button('tour', 'play', this.getAttribute('label') || VZ.t('tour'), { cls: 'primary' });
      const btn = this.firstElementChild;
      btn.addEventListener('click', async () => {
        try { await VZ.lib('tour'); } catch (e) { return VZ.toast(`vz-tour: ${e.message}`); }
        const steps = stops.map(s => ({ element: document.querySelector(s.sel) || undefined, popover: { title: s.title, description: s.html } }));
        window.driver.js.driver({
          showProgress: true, steps, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches,
          nextBtnText: VZ.t('next'), prevBtnText: VZ.t('prev'), doneBtnText: VZ.t('done'), progressText: '{{current}} / {{total}}',
        }).drive();
      });
    }
  }

  VZ.define('vz-tour', VzTour);
})();

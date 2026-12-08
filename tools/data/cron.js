/* vz-cron — a cron expression followed by what it means in plain English.
   <vz-cron>30 9 * * 1-5</vz-cron>        → 30 9 * * 1-5  "At 09:30, Monday through Friday"
   <vz-cron tz="UTC">50 * * * *</vz-cron>  → adds the time zone after the sentence
   Five, six (with seconds) or seven fields, ranges, lists and step values; 24-hour clock. Translated by cronstrue.
   In Markdown: a ```cron fence with one expression per line. A malformed expression shows its error in place. */
(() => {
  class VzCron extends HTMLElement {
    async connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      const expr = this.textContent.trim();
      const tz = this.getAttribute('tz');
      let text;
      try {
        await VZ.lib('cron');
        text = cronstrue.toString(expr, { use24HourTimeFormat: true, verbose: false });
      } catch (e) {
        return VZ.fail(this, `vz-cron: ${String(e.message || e)}`);
      }
      this.innerHTML = `<code class="dcron-expr">${VZ.esc(expr)}</code><span class="dcron-say">${VZ.esc(text)}${tz ? ` (${VZ.esc(tz)})` : ''}</span>`;
    }
  }

  VZ.define('vz-cron', VzCron);
})();

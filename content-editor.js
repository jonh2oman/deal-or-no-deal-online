/**
 * Shared In-App Question & Puzzle Pack Editor (JSON Import/Export + LocalStorage)
 */
(function () {
  window.ContentPackEditor = {
    load(storageKey, fallbackData) {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
      return JSON.parse(JSON.stringify(fallbackData));
    },

    open({ title, storageKey, currentData, defaultData, onApply }) {
      let modal = document.getElementById('content-pack-editor-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'content-pack-editor-modal';
        modal.className = 'modal-overlay hidden';
        modal.innerHTML = `
          <div class="modal-glass admin-modal-content" style="max-width: 760px; width: 92vw;">
            <div class="modal-header">
              <div class="modal-title-group">
                <h2 id="cpe-title">📝 Edit Game Content</h2>
                <p>Edit JSON directly, upload a .json file, or export your custom pack.</p>
              </div>
              <button id="cpe-close-btn" class="close-modal-btn" type="button">&times;</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              <label class="btn btn-secondary" style="cursor:pointer;">
                📂 Import .json <input id="cpe-file-input" type="file" accept=".json,application/json" style="display:none;">
              </label>
              <button id="cpe-export-btn" class="btn btn-secondary" type="button">💾 Export .json</button>
              <button id="cpe-reset-btn" class="btn btn-secondary" type="button">🔄 Reset Defaults</button>
            </div>
            <textarea id="cpe-textarea" class="input-field" rows="16" style="width:100%;font-family:monospace;font-size:0.82rem;line-height:1.4;resize:vertical;"></textarea>
            <div id="cpe-error" style="color:#f87171;font-size:0.85rem;margin-top:6px;min-height:1.1em;"></div>
            <div class="modal-footer">
              <button id="cpe-save-btn" class="btn btn-primary btn-large" type="button">✅ Save &amp; Apply Pack</button>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
      }

      const titleEl = document.getElementById('cpe-title');
      const textarea = document.getElementById('cpe-textarea');
      const errEl = document.getElementById('cpe-error');
      const closeBtn = document.getElementById('cpe-close-btn');
      const fileInput = document.getElementById('cpe-file-input');
      const exportBtn = document.getElementById('cpe-export-btn');
      const resetBtn = document.getElementById('cpe-reset-btn');
      const saveBtn = document.getElementById('cpe-save-btn');

      titleEl.textContent = title || '📝 Edit Game Content';
      textarea.value = JSON.stringify(currentData, null, 2);
      errEl.textContent = '';

      closeBtn.onclick = () => modal.classList.add('hidden');
      resetBtn.onclick = () => {
        textarea.value = JSON.stringify(defaultData, null, 2);
        errEl.textContent = '';
      };
      exportBtn.onclick = () => {
        const blob = new Blob([textarea.value], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${storageKey || 'game-pack'}.json`;
        a.click();
        URL.revokeObjectURL(url);
      };
      fileInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          textarea.value = String(reader.result || '');
          errEl.textContent = '';
        };
        reader.readAsText(file);
      };
      saveBtn.onclick = () => {
        try {
          const parsed = JSON.parse(textarea.value);
          if (!Array.isArray(parsed) || parsed.length === 0) {
            errEl.textContent = 'Pack must be a non-empty JSON array.';
            return;
          }
          localStorage.setItem(storageKey, JSON.stringify(parsed));
          if (onApply) onApply(parsed);
          modal.classList.add('hidden');
        } catch (err) {
          errEl.textContent = `Invalid JSON: ${err.message}`;
        }
      };

      modal.classList.remove('hidden');
    }
  };
})();

/**
 * contact.js — Copy-to-clipboard for the contact terminal panel.
 * Swaps the copy icon for a checkmark briefly instead of using a toast,
 * so the feedback stays inside the row that was clicked.
 */
const CHECK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>';

export function initContactCopy() {
  const buttons = document.querySelectorAll('.contact-terminal__copy');

  buttons.forEach((btn) => {
    const originalIcon = btn.innerHTML;
    let resetTimer = null;

    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      if (!value || !navigator.clipboard) return;

      try {
        await navigator.clipboard.writeText(value);
      } catch {
        return;
      }

      clearTimeout(resetTimer);
      btn.innerHTML = CHECK_ICON;
      btn.classList.add('is-copied');
      btn.setAttribute('aria-label', 'Copied');

      resetTimer = setTimeout(() => {
        btn.innerHTML = originalIcon;
        btn.classList.remove('is-copied');
        btn.setAttribute('aria-label', 'Copy');
      }, 1600);
    });
  });
}

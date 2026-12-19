// Contact page: copy the email address to the clipboard.
{
  const b = document.getElementById('copy'), out = document.getElementById('copied');
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('hello@unmarkeddestination.com'); out.textContent = 'Copied.'; }
    catch (e) { out.textContent = 'Copy failed. Select the address above instead.'; }
  });
}

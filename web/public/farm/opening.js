/* Building T3's screen puts this into T3's own first page (stamp.mjs), so the farm's picture is there
   from the first moment. T3 clears its opening screen by itself, and farmPicture.ts takes over. */
(() => {
  try {
    const page = window.desktopBridge ? location.hash.slice(1) || "/" : location.pathname,
      p = JSON.parse(localStorage.getItem("cowcatbird:picture")),
      shell = document.getElementById("boot-shell");
    if (page != "/" || !p || !shell || localStorage.getItem("cowcatbird:look") != "farm") return;
    const w = innerWidth - p.x,
      h = innerHeight - p.y,
      shape = w / h / (p.w / p.h);
    if (w < 400 || h < 200 || shape > 1.25 || shape < 0.8) return;
    const img = new Image();
    img.alt = "";
    img.decoding = "sync";
    img.src = p.src;
    img.style.cssText = `position:absolute;left:${p.x}px;top:${p.y}px;width:${w}px;height:${h}px;object-fit:cover`;
    shell.prepend(img);
    document.getElementById("boot-shell-logo").style.visibility = "hidden";
    /* T3's own messages stay readable on top */
    document.getElementById("boot-shell-progress").style.cssText =
      `padding:12px 16px;border-radius:12px;background:${getComputedStyle(shell).backgroundColor}`;
  } catch {}
})();

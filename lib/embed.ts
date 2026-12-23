/** Runs inside the listening room: tells the page around it how tall the room is. */
export const FRAME_SCRIPT = `(function () {
  if (window.parent === window) return;
  var root = document.documentElement, room = document.getElementById("room"), last = 0;
  root.setAttribute("data-embedded", "");
  function send(force) {
    var height = Math.ceil(room.getBoundingClientRect().height);
    if (!force && height === last) return;
    last = height;
    window.parent.postMessage({ type: "soul-song:height", height: height }, "*");
  }
  new ResizeObserver(function () { send(false); }).observe(room);
  window.addEventListener("message", function (event) {
    if (event.source !== window.parent || !event.data || event.data.type !== "soul-song:hello") return;
    root.setAttribute("data-autosize", "");
    send(true);
  });
  send(true);
})();`;

/** What the site owner pastes into their own website. */
export function embedSnippet(origin: string): string {
  return `<iframe
  id="soul-song"
  src="${origin}/"
  title="Every Soul Has a Song"
  style="width:100%;height:900px;border:0;display:block"
  allow="autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write; web-share"
  allowfullscreen
></iframe>
<script>
(function () {
  var frame = document.getElementById("soul-song");
  var origin = "${origin}";
  function hello() { frame.contentWindow.postMessage({ type: "soul-song:hello" }, origin); }
  window.addEventListener("message", function (event) {
    if (event.source !== frame.contentWindow || event.origin !== origin) return;
    if (!event.data || event.data.type !== "soul-song:height") return;
    if (!frame.dataset.ready) { frame.dataset.ready = "1"; hello(); }
    frame.style.height = event.data.height + "px";
  });
  frame.addEventListener("load", hello);
})();
</script>`;
}

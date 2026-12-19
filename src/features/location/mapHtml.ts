// The map page shown inside a WebView (phone) or an iframe (web preview). It uses Leaflet with OpenStreetMap tiles,
// so there is no API key or billing. The app talks to it with messages: {type:"markers", items} and {type:"focus", id}.
export interface MapMarker {
  id: string;
  name: string;
  sub: string; // second line in the popup, e.g. "Seen 5 min ago"
  lat: number;
  lng: number;
  initials: string; // shown inside the round pin
  bg: string; // pin colours (same as the staff avatar)
  fg: string;
  live: boolean; // at work right now (green ring) or not (grey ring)
}

// photos: marker id -> JPEG as base64 (the person's check-in selfie). Sent once, apart from the markers, because it is large.
export type MapMessage =
  | { type: "markers"; items: MapMarker[] }
  | { type: "photos"; items: Record<string, string> }
  | { type: "focus"; id: string };

export const MAP_HTML = `<!doctype html>
<html><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="">
<style>
  html, body, #map { height: 100%; margin: 0; background: #E6EEF9; font-family: sans-serif; }
  .pin { display: flex; flex-direction: column; align-items: center; }
  .pin .dot { width: 38px; height: 38px; border-radius: 50%; box-sizing: border-box; border: 3px solid #fff; display: flex; align-items: center;
              justify-content: center; font-weight: 700; font-size: 14px; box-shadow: 0 1px 5px rgba(0,0,0,.45); }
  .pin .dot.has-photo { background-size: cover; background-position: center; color: transparent; }
  .pop img { display: block; width: 64px; height: 64px; border-radius: 8px; object-fit: cover; margin-bottom: 6px; }
  .pin .tag { margin-top: 3px; max-width: 110px; padding: 1px 7px; border-radius: 9px; background: rgba(255,255,255,.95); color: #1A2433;
              font-size: 11px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-shadow: 0 1px 3px rgba(0,0,0,.3); }
  .leaflet-div-icon { background: none; border: 0; }
  .pop b { display: block; font-size: 14px; }
  .pop span { font-size: 12px; color: #555; }
  #err { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; text-align: center;
         padding: 24px; color: #6B7686; font-size: 14px; z-index: 1000; }
</style>
</head><body>
<div id="map"></div>
<div id="err">The map could not load. Check the internet connection. The list below still works.</div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
<script>
(function () {
  if (typeof L === "undefined") { document.getElementById("err").style.display = "flex"; return; }
  var map = L.map("map", { zoomControl: true, attributionControl: true }).setView([20.59, 78.96], 4);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);
  var markers = {};
  var shown = {};
  var photos = {};
  var lastIds = "";

  function popup(m) {
    var box = document.createElement("div");
    box.className = "pop";
    if (photos[m.id]) { var im = document.createElement("img"); im.src = "data:image/jpeg;base64," + photos[m.id]; box.appendChild(im); }
    var b = document.createElement("b"); b.textContent = m.name;
    var s = document.createElement("span"); s.textContent = m.sub;
    box.appendChild(b); box.appendChild(s);
    return box;
  }

  function pinIcon(m) {
    var box = document.createElement("div");
    box.className = "pin";
    var dot = document.createElement("div");
    dot.className = "dot";
    dot.textContent = m.initials;
    dot.style.background = m.bg;
    dot.style.color = photos[m.id] ? "transparent" : m.fg;
    if (photos[m.id]) { dot.className = "dot has-photo"; dot.style.backgroundImage = "url(data:image/jpeg;base64," + photos[m.id] + ")"; }
    dot.style.borderColor = m.live ? "#1F9D55" : "#9AA4B2";
    var tag = document.createElement("div");
    tag.className = "tag";
    tag.textContent = m.name.split(" ")[0];
    box.appendChild(dot); box.appendChild(tag);
    return L.divIcon({ html: box, className: "", iconSize: [110, 62], iconAnchor: [55, 19], popupAnchor: [0, -20] });
  }

  function setMarkers(items) {
    Object.keys(markers).forEach(function (k) { map.removeLayer(markers[k]); });
    markers = {};
    shown = {};
    var pts = [];
    items.forEach(function (m) {
      var c = L.marker([m.lat, m.lng], { icon: pinIcon(m), riseOnHover: true });
      c.bindPopup(popup(m));
      c.addTo(map);
      markers[m.id] = c;
      shown[m.id] = m;
      pts.push([m.lat, m.lng]);
    });
    var ids = items.map(function (m) { return m.id; }).sort().join(",");
    if (ids !== lastIds && pts.length) {
      map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
    }
    lastIds = ids;
  }

  // Faces arrive after (or before) the markers: redraw the pins that now have one.
  function setPhotos(items) {
    photos = items || {};
    Object.keys(markers).forEach(function (id) {
      markers[id].setIcon(pinIcon(shown[id]));
      markers[id].bindPopup(popup(shown[id]));
    });
  }

  function focus(id) {
    var c = markers[id];
    if (!c) return;
    map.setView(c.getLatLng(), Math.max(map.getZoom(), 15));
    c.openPopup();
  }

  function onMessage(e) {
    var d = e.data;
    if (typeof d === "string") { try { d = JSON.parse(d); } catch (x) { return; } }
    if (!d || typeof d !== "object") return;
    if (d.type === "markers" && Array.isArray(d.items)) setMarkers(d.items);
    else if (d.type === "photos" && d.items && typeof d.items === "object") setPhotos(d.items);
    else if (d.type === "focus" && typeof d.id === "string") focus(d.id);
  }
  window.addEventListener("message", onMessage);
  document.addEventListener("message", onMessage);
  window.__ready = true;
})();
</script>
</body></html>`;

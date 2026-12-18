// The map page shown inside a WebView (phone) or an iframe (web preview). It uses Leaflet with OpenStreetMap tiles,
// so there is no API key or billing. The app talks to it with messages: {type:"markers", items} and {type:"focus", id}.
export interface MapMarker {
  id: string;
  name: string;
  sub: string; // second line in the popup, e.g. "Seen 5 min ago"
  lat: number;
  lng: number;
}

export type MapMessage = { type: "markers"; items: MapMarker[] } | { type: "focus"; id: string };

export const MAP_HTML = `<!doctype html>
<html><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="">
<style>
  html, body, #map { height: 100%; margin: 0; background: #E6EEF9; font-family: sans-serif; }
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
  var lastIds = "";

  function popup(m) {
    var box = document.createElement("div");
    box.className = "pop";
    var b = document.createElement("b"); b.textContent = m.name;
    var s = document.createElement("span"); s.textContent = m.sub;
    box.appendChild(b); box.appendChild(s);
    return box;
  }

  function setMarkers(items) {
    Object.keys(markers).forEach(function (k) { map.removeLayer(markers[k]); });
    markers = {};
    var pts = [];
    items.forEach(function (m) {
      var c = L.circleMarker([m.lat, m.lng], { radius: 9, color: "#fff", weight: 2, fillColor: "#0B4A9E", fillOpacity: 1 });
      c.bindPopup(popup(m));
      c.addTo(map);
      markers[m.id] = c;
      pts.push([m.lat, m.lng]);
    });
    var ids = items.map(function (m) { return m.id; }).sort().join(",");
    if (ids !== lastIds && pts.length) {
      map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
    }
    lastIds = ids;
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
    else if (d.type === "focus" && typeof d.id === "string") focus(d.id);
  }
  window.addEventListener("message", onMessage);
  document.addEventListener("message", onMessage);
  window.__ready = true;
})();
</script>
</body></html>`;

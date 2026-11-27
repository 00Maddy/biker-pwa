// Parses GPX files and exports recorded tracks to GPX format
export function parseGPX(xmlText) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, 'text/xml');

  const trackPoints = [];
  const waypoints = [];

  // Parse Track Points (<trkpt>)
  const trkpts = xml.querySelectorAll('trkpt');
  trkpts.forEach((pt) => {
    const lat = parseFloat(pt.getAttribute('lat'));
    const lon = parseFloat(pt.getAttribute('lon'));
    const eleNode = pt.querySelector('ele');
    const ele = eleNode ? parseFloat(eleNode.textContent) : null;
    if (!isNaN(lat) && !isNaN(lon)) {
      trackPoints.push({ lat, lng: lon, ele });
    }
  });

  // If no <trkpt>, check for route points (<rtept>)
  if (trackPoints.length === 0) {
    const rtepts = xml.querySelectorAll('rtept');
    rtepts.forEach((pt) => {
      const lat = parseFloat(pt.getAttribute('lat'));
      const lon = parseFloat(pt.getAttribute('lon'));
      if (!isNaN(lat) && !isNaN(lon)) {
        trackPoints.push({ lat, lng: lon });
      }
    });
  }

  // Parse Waypoints (<wpt>)
  const wpts = xml.querySelectorAll('wpt');
  wpts.forEach((pt) => {
    const lat = parseFloat(pt.getAttribute('lat'));
    const lon = parseFloat(pt.getAttribute('lon'));
    const nameNode = pt.querySelector('name');
    const descNode = pt.querySelector('desc');
    const typeNode = pt.querySelector('type');
    if (!isNaN(lat) && !isNaN(lon)) {
      waypoints.push({
        lat,
        lng: lon,
        name: nameNode ? nameNode.textContent : 'Waypoint',
        desc: descNode ? descNode.textContent : '',
        type: typeNode ? typeNode.textContent : 'Stop'
      });
    }
  });

  return { trackPoints, waypoints };
}

// Generates a GPX XML string from recorded coordinates
export function exportToGPX(trackName, points) {
  const nowIso = new Date().toISOString();
  let gpx = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  gpx += `<gpx version="1.1" creator="MotoSquad Biker Companion" xmlns="http://www.topografix.com/GPX/1/1">\n`;
  gpx += `  <metadata>\n    <name>${trackName || 'Bike Trip Ride'}</name>\n    <time>${nowIso}</time>\n  </metadata>\n`;
  gpx += `  <trk>\n    <name>${trackName || 'Bike Ride'}</name>\n    <trkseg>\n`;

  points.forEach((pt) => {
    const timeIso = pt.time ? new Date(pt.time).toISOString() : nowIso;
    gpx += `      <trkpt lat="${pt.lat}" lon="${pt.lng}">\n`;
    if (pt.ele != null) gpx += `        <ele>${pt.ele.toFixed(1)}</ele>\n`;
    gpx += `        <time>${timeIso}</time>\n`;
    if (pt.speed != null) gpx += `        <speed>${(pt.speed / 3.6).toFixed(2)}</speed>\n`;
    gpx += `      </trkpt>\n`;
  });

  gpx += `    </trkseg>\n  </trk>\n</gpx>`;
  return gpx;
}

// Download GPX file directly to phone
export function downloadGPXFile(filename, gpxContent) {
  const blob = new Blob([gpxContent], { type: 'application/gpx+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.gpx') ? filename : `${filename}.gpx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Generate sample scenic mountain pass route around coordinates for desk testing
export function generateSampleRoute(centerLat, centerLng) {
  const points = [];
  const radius = 0.02; // ~2km loop
  for (let i = 0; i <= 30; i++) {
    const angle = (i / 30) * Math.PI * 2;
    // Scenic winding loop
    const lat = centerLat + Math.sin(angle) * radius + Math.sin(angle * 3) * 0.003;
    const lng = centerLng + Math.cos(angle) * (radius * 1.3) + Math.cos(angle * 2) * 0.003;
    points.push({ lat, lng });
  }

  const waypoints = [
    { lat: points[5].lat, lng: points[5].lng, name: '⛽ Fuel Stop (HPCL)', type: 'fuel' },
    { lat: points[12].lat, lng: points[12].lng, name: '☕ Mountain Chai Dhaba', type: 'food' },
    { lat: points[20].lat, lng: points[20].lng, name: '📸 Sunset Viewpoint', type: 'scenic' }
  ];

  return { trackPoints: points, waypoints };
}

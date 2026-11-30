// Parses GPX files and exports recorded tracks to GPX format
export function parseGPX(xmlText) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, 'text/xml');
  if (xml.querySelector('parsererror')) throw new Error('Invalid GPX XML');

  const trackPoints = [];
  const trackSegments = [];
  const waypoints = [];
  const coordinate = (value) => value == null || value.trim() === '' ? NaN : Number(value);

  const parsePoint = (pt) => {
    const lat = coordinate(pt.getAttribute('lat'));
    const lon = coordinate(pt.getAttribute('lon'));
    const eleNode = pt.querySelector('ele');
    const ele = eleNode && eleNode.textContent.trim() !== '' ? Number(eleNode.textContent) : null;
    const time = pt.querySelector('time')?.textContent;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      throw new Error('GPX contains an invalid coordinate');
    }
    return { lat, lng: lon, ele: Number.isFinite(ele) ? ele : null, ...(time && Number.isFinite(Date.parse(time)) ? { time } : {}) };
  };
  xml.querySelectorAll('trkseg').forEach((segment) => {
    const points = Array.from(segment.querySelectorAll('trkpt'), parsePoint).filter(Boolean);
    if (points.length) trackSegments.push(points);
  });
  trackPoints.push(...trackSegments.flat());

  // If no <trkpt>, check for route points (<rtept>)
  if (trackPoints.length === 0) {
    xml.querySelectorAll('rte').forEach((route) => {
      const points = Array.from(route.querySelectorAll('rtept'), parsePoint).filter(Boolean);
      if (points.length) trackSegments.push(points);
    });
    trackPoints.push(...trackSegments.flat());
  }

  // Parse Waypoints (<wpt>)
  const wpts = xml.querySelectorAll('wpt');
  wpts.forEach((pt) => {
    const lat = coordinate(pt.getAttribute('lat'));
    const lon = coordinate(pt.getAttribute('lon'));
    const nameNode = pt.querySelector('name');
    const descNode = pt.querySelector('desc');
    const typeNode = pt.querySelector('type');
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      throw new Error('GPX contains an invalid waypoint');
    }
    waypoints.push({
      lat,
      lng: lon,
      name: nameNode ? nameNode.textContent : 'Waypoint',
      desc: descNode ? descNode.textContent : '',
      type: typeNode ? typeNode.textContent : 'Stop'
    });
  });

  return { trackPoints, trackSegments, waypoints };
}

// Generates a GPX XML string from recorded coordinates
export function exportToGPX(trackName, points, waypoints = [], segments = null) {
  const nowIso = new Date().toISOString();
  const escapeXml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  }[char]));
  const name = escapeXml(trackName || 'Bike Trip Ride');
  let gpx = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  gpx += `<gpx version="1.1" creator="Bikerwala Biker Companion" xmlns="http://www.topografix.com/GPX/1/1">\n`;
  gpx += `  <metadata>\n    <name>${name}</name>\n    <time>${nowIso}</time>\n  </metadata>\n`;

  waypoints.forEach((point) => {
    gpx += `  <wpt lat="${point.lat}" lon="${point.lng}"><name>${escapeXml(point.name || 'Waypoint')}</name>`;
    if (point.desc) gpx += `<desc>${escapeXml(point.desc)}</desc>`;
    if (point.type) gpx += `<type>${escapeXml(point.type)}</type>`;
    gpx += '</wpt>\n';
  });
  const groups = segments?.length ? segments : [points];
  if (groups.some((group) => group.length)) {
    gpx += `  <trk>\n    <name>${name}</name>\n`;
    groups.forEach((group) => {
      gpx += '    <trkseg>\n';
      group.forEach((pt) => {
        const timeIso = pt.time && Number.isFinite(new Date(pt.time).getTime()) ? new Date(pt.time).toISOString() : null;
        gpx += `      <trkpt lat="${pt.lat}" lon="${pt.lng}">\n`;
        if (Number.isFinite(pt.ele)) gpx += `        <ele>${pt.ele}</ele>\n`;
        if (timeIso) gpx += `        <time>${timeIso}</time>\n`;
        if (pt.speed != null) gpx += `        <speed>${(pt.speed / 3.6).toFixed(2)}</speed>\n`;
        gpx += `      </trkpt>\n`;
      });
      gpx += '    </trkseg>\n';
    });
    gpx += '  </trk>\n';
  }
  gpx += '</gpx>';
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

// Read the few facts the content check needs from an MP4 file, without any dependency:
// how long it runs, what kinds of track it has, and whether its index comes before the data
// (so that playback can start while the file is still arriving).

const CONTAINERS = new Set(['moov', 'trak', 'mdia']);

function* boxes(buffer, start, end) {
  let at = start;
  while (at + 8 <= end) {
    let size = buffer.readUInt32BE(at);
    const type = buffer.toString('latin1', at + 4, at + 8);
    let header = 8;
    if (size === 1) { size = Number(buffer.readBigUInt64BE(at + 8)); header = 16; }
    else if (size === 0) size = end - at; // "to the end of the file"
    if (size < header || at + size > end) throw new Error(`Not a well-formed MP4 file: box "${type}" at byte ${at}`);
    yield { type, at, body: at + header, end: at + size };
    at += size;
  }
}

/**
 * @param {Buffer} buffer   the whole file
 * @returns {{ seconds: number, tracks: string[], fastStart: boolean }}
 *   tracks: handler types, e.g. ['vide'] for picture only, ['vide', 'soun'] with sound
 */
export function mp4Info(buffer) {
  let seconds = null;
  const tracks = [];
  const order = [];
  const walk = (start, end, depth) => {
    for (const box of boxes(buffer, start, end)) {
      if (depth === 0) order.push(box.type);
      if (box.type === 'mvhd') {
        const version = buffer.readUInt8(box.body);
        const timescale = buffer.readUInt32BE(box.body + (version === 1 ? 20 : 12));
        const duration = version === 1 ? Number(buffer.readBigUInt64BE(box.body + 24)) : buffer.readUInt32BE(box.body + 16);
        seconds = duration / timescale;
      } else if (box.type === 'hdlr') {
        tracks.push(buffer.toString('latin1', box.body + 8, box.body + 12));
      } else if (CONTAINERS.has(box.type)) {
        walk(box.body, box.end, depth + 1);
      }
    }
  };
  walk(0, buffer.length, 0);
  if (seconds === null) throw new Error('Not an MP4 file: no movie header');
  return { seconds, tracks, fastStart: order.includes('moov') && order.indexOf('moov') < order.indexOf('mdat') };
}

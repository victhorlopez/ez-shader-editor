// A .zip with some files, as the format says: https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT
const table = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let i = 0; i < 8; ++i) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value;
});

function getChecksum(bytes) {
    let value = ~0;
    for (const byte of bytes) value = table[(value ^ byte) & 255] ^ (value >>> 8);
    return ~value >>> 0;
}

// Each field is [bytes, number], the lowest byte goes first
function write(fields) {
    const view = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)));
    let offset = 0;
    for (const [size, value] of fields) {
        if (size === 4) view.setUint32(offset, value, true);
        else view.setUint16(offset, value, true);
        offset += size;
    }
    return view.buffer;
}

/**
 * @param {Array} files [{path, blob}]
 * @return {Promise<Blob>}
 */
export async function zip(files) {
    const now = new Date();
    const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
    const date = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
    const parts = [], index = [];
    let offset = 0;
    for (const { path, blob } of files) {
        const name = new TextEncoder().encode(path);
        const data = await new Response(blob.stream().pipeThrough(new CompressionStream('deflate-raw'))).blob();
        // the same in the file and in the index: version, names in UTF-8, deflate...
        const common = [[2, 20], [2, 0x800], [2, 8], [2, time], [2, date], [4, getChecksum(new Uint8Array(await blob.arrayBuffer()))],
            [4, data.size], [4, blob.size], [2, name.length], [2, 0]];
        const header = write([[4, 0x04034b50], ...common]);
        parts.push(header, name, data);
        index.push(write([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), name);
        offset += header.byteLength + name.length + data.size;
    }
    const size = index.reduce((sum, part) => sum + part.byteLength, 0);
    const end = write([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]]);
    return new Blob([...parts, ...index, end], { type: 'application/zip' });
}

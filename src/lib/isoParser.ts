import type { ImageCategory, IsoMetadata } from '../types/bootforge';

// Reads real ISO 9660 Primary Volume Descriptor, El Torito boot record,
// UDF recognition sequence, and MBR signature directly from the user's selected file.

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  let out = '';
  for (let i = start; i < start + length && i < bytes.length; i++) {
    const c = bytes[i];
    if (c === 0) break;
    out += c >= 32 && c <= 126 ? String.fromCharCode(c) : '';
  }
  return out.trim();
}

function classifyCategory(fileName: string, volumeId: string, systemId: string, sizeBytes: number): ImageCategory {
  const combined = `${fileName} ${volumeId} ${systemId}`.toLowerCase();
  if (combined.includes('win11') || combined.includes('windows 11') || combined.includes('windows_11') || combined.includes('cccoma')) {
    return 'windows11';
  }
  if (combined.includes('win10') || combined.includes('windows 10') || combined.includes('windows_10') || combined.includes('j_ccsa')) {
    return 'windows10';
  }
  if (combined.includes('win8') || combined.includes('windows 8') || combined.includes('win7') || combined.includes('windows')) {
    return 'windows8';
  }
  if (combined.includes('ubuntu') || combined.includes('kubuntu') || combined.includes('xubuntu') || combined.includes('mint') || combined.includes('pop-os') || combined.includes('kali') || combined.includes('zorin')) {
    return 'linux-ubuntu';
  }
  if (combined.includes('debian') || combined.includes('tails') || combined.includes('proxmox')) {
    return 'linux-debian';
  }
  if (combined.includes('fedora') || combined.includes('centos') || combined.includes('rocky') || combined.includes('alma') || combined.includes('rhel')) {
    return 'linux-fedora';
  }
  if (combined.includes('arch') || combined.includes('manjaro') || combined.includes('endeavour') || combined.includes('cachy')) {
    return 'linux-arch';
  }
  if (combined.includes('clonezilla') || combined.includes('gparted') || combined.includes('rescue') || combined.includes('memtest') || combined.includes('systemrescue')) {
    return 'linux-utility';
  }
  if (/\.(img|raw|dd|vhd|vhdx|gz|xz|zst)$/i.test(fileName)) {
    return 'raw-disk';
  }
  // Heuristic: large UDF/ISO > 4.2GB is frequently Windows 11/10
  if (sizeBytes > 4.2 * 1024 * 1024 * 1024 && combined.includes('udf')) {
    return 'windows11';
  }
  return 'generic';
}

export async function parseImageFile(file: File): Promise<IsoMetadata> {
  const lower = file.name.toLowerCase();
  const isGzip = lower.endsWith('.gz');
  const isVhd = lower.endsWith('.vhd') || lower.endsWith('.vhdx');
  const isRaw = lower.endsWith('.img') || lower.endsWith('.raw') || lower.endsWith('.dd');

  let hasMbrSignature = false;
  let hasElTorito = false;
  let hasUdfDescriptor = false;
  let volumeId = '';
  let systemId = '';
  let publisherId = '';
  let preparerId = '';
  let isIso9660 = false;

  // Read first 512 bytes for MBR boot signature (0x55AA)
  if (file.size >= 512) {
    const mbrBuf = new Uint8Array(await file.slice(0, 512).arrayBuffer());
    hasMbrSignature = mbrBuf[510] === 0x55 && mbrBuf[511] === 0xaa;
  }

  // Scan ISO 9660 volume descriptors starting at sector 16 (byte offset 32768)
  const sectorSize = 2048;
  const maxSectorsToScan = 16;
  const scanOffset = 16 * sectorSize;

  if (file.size >= scanOffset + sectorSize) {
    const bytesToRead = Math.min(maxSectorsToScan * sectorSize, file.size - scanOffset);
    const descBuf = new Uint8Array(await file.slice(scanOffset, scanOffset + bytesToRead).arrayBuffer());

    for (let s = 0; s * sectorSize + sectorSize <= descBuf.length; s++) {
      const base = s * sectorSize;
      const type = descBuf[base];
      const ident = readAscii(descBuf, base + 1, 5);

      if (ident === 'CD001') {
        isIso9660 = true;
        if (type === 1 && !volumeId) {
          systemId = readAscii(descBuf, base + 8, 32);
          volumeId = readAscii(descBuf, base + 40, 32);
          publisherId = readAscii(descBuf, base + 318, 128);
          preparerId = readAscii(descBuf, base + 446, 128);
        } else if (type === 0) {
          const bootSystem = readAscii(descBuf, base + 7, 32);
          if (bootSystem.includes('EL TORITO')) {
            hasElTorito = true;
          }
        } else if (type === 255) {
          // Volume Descriptor Set Terminator
          continue;
        }
      } else if (ident === 'BEA01' || ident === 'NSR02' || ident === 'NSR03') {
        hasUdfDescriptor = true;
      }
    }
  }

  let format: IsoMetadata['format'] = 'ISO 9660';
  if (isGzip) format = 'Gzip Compressed Image';
  else if (isVhd) format = 'VHD Image';
  else if (isRaw && !isIso9660) format = 'Raw Disk Image';
  else if (isIso9660 && hasUdfDescriptor) format = 'ISO 9660 + UDF';
  else if (isIso9660) format = 'ISO 9660';
  else format = 'Raw Disk Image';

  const category = classifyCategory(file.name, volumeId, systemId, file.size);
  const supportsPersistence =
    category === 'linux-ubuntu' || category === 'linux-debian';
  const hasFileOver4GB =
    category === 'windows11' ||
    category === 'windows10' ||
    (hasUdfDescriptor && file.size > 4.4 * 1024 * 1024 * 1024);

  let estimatedIsoType = 'Bootable optical / disk image';
  if (category === 'windows11') estimatedIsoType = 'Windows 11 Setup Image';
  else if (category === 'windows10') estimatedIsoType = 'Windows 10 Setup Image';
  else if (category === 'windows8') estimatedIsoType = 'Windows Setup Image';
  else if (category === 'linux-ubuntu') estimatedIsoType = 'Linux Live ISOHybrid (Ubuntu/Debian family)';
  else if (category === 'linux-debian') estimatedIsoType = 'Debian Live ISOHybrid';
  else if (category === 'linux-fedora') estimatedIsoType = 'Fedora / RHEL Live ISOHybrid';
  else if (category === 'linux-arch') estimatedIsoType = 'Arch Linux Live ISOHybrid';
  else if (category === 'linux-utility') estimatedIsoType = 'System Utility Live ISO';
  else if (isGzip || isVhd || isRaw) estimatedIsoType = 'Raw sector-by-sector disk image';

  const fallbackVol = file.name.replace(/\.[^.]+$/, '').toUpperCase().slice(0, 32);

  return {
    fileName: file.name,
    sizeBytes: file.size,
    lastModified: file.lastModified,
    isRealFile: true,
    format,
    volumeId: volumeId || fallbackVol,
    systemId: systemId || (isIso9660 ? 'Generic ISO 9660' : 'Raw Binary'),
    publisherId: publisherId || 'Not specified in image header',
    preparerId: preparerId || 'Not specified in image header',
    hasElTorito,
    hasMbrSignature,
    hasUdfDescriptor,
    hasDualBootHint: hasElTorito && hasMbrSignature,
    category,
    supportsPersistence,
    hasFileOver4GB,
    estimatedIsoType,
    rawFile: file,
  };
}

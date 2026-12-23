import type {
  Advisory,
  BootSelectionId,
  FileSystemType,
  IsoDownloadEntry,
  IsoMetadata,
  PartitionScheme,
  PartitionSegment,
  RufusConfig,
  TargetDevice,
  TargetSystem,
} from '../types/bootforge';

export const GB = 1024 * 1024 * 1024;
export const MB = 1024 * 1024;

export const DEFAULT_DEVICES: TargetDevice[] = [
  {
    id: 'usb-32',
    label: 'SanDisk Ultra Flair 3.2 (32 GB)',
    sizeBytes: 31.0 * GB,
    interfaceType: 'USB 3.2',
    isHardDrive: false,
    devicePathUnix: '/dev/sdb',
    devicePathWin: '\\\\.\\PhysicalDrive1',
  },
  {
    id: 'usb-64',
    label: 'Samsung BAR Plus (64 GB)',
    sizeBytes: 59.6 * GB,
    interfaceType: 'USB 3.1',
    isHardDrive: false,
    devicePathUnix: '/dev/sdc',
    devicePathWin: '\\\\.\\PhysicalDrive2',
  },
  {
    id: 'usb-16',
    label: 'Kingston DataTraveler (16 GB)',
    sizeBytes: 14.9 * GB,
    interfaceType: 'USB 3.0',
    isHardDrive: false,
    devicePathUnix: '/dev/sdd',
    devicePathWin: '\\\\.\\PhysicalDrive3',
  },
  {
    id: 'usb-128',
    label: 'Corsair Flash Voyager (128 GB)',
    sizeBytes: 115.2 * GB,
    interfaceType: 'USB-C',
    isHardDrive: false,
    devicePathUnix: '/dev/sde',
    devicePathWin: '\\\\.\\PhysicalDrive4',
  },
  {
    id: 'hdd-500',
    label: 'WD My Passport External (500 GB)',
    sizeBytes: 465.7 * GB,
    interfaceType: 'External HDD',
    isHardDrive: true,
    devicePathUnix: '/dev/sdf',
    devicePathWin: '\\\\.\\PhysicalDrive5',
  },
];

export const BOOT_SELECTION_OPTIONS: { id: BootSelectionId; label: string; group: string }[] = [
  { id: 'non-bootable', label: 'Non bootable', group: 'Standard' },
  { id: 'iso', label: 'Disk or ISO image (Please select)', group: 'Standard' },
  { id: 'freedos', label: 'FreeDOS', group: 'Legacy / DOS' },
  { id: 'msdos', label: 'MS-DOS', group: 'Legacy / DOS' },
  { id: 'syslinux-407', label: 'Syslinux 4.07', group: 'Bootloaders' },
  { id: 'syslinux-604', label: 'Syslinux 6.04', group: 'Bootloaders' },
  { id: 'reactos', label: 'ReactOS', group: 'Bootloaders' },
  { id: 'grub-212', label: 'Grub 2.12', group: 'Bootloaders' },
  { id: 'grub4dos', label: 'Grub4DOS 0.4.6a', group: 'Bootloaders' },
  { id: 'uefi-ntfs', label: 'UEFI:NTFS', group: 'Bootloaders' },
];

export const ISO_DOWNLOAD_CATALOG: IsoDownloadEntry[] = [
  {
    id: 'win11',
    family: 'Windows 11',
    category: 'windows11',
    versions: [
      {
        version: '24H2 (Build 26100)',
        editions: ['Windows 11 Home/Pro/Edu', 'Windows 11 Enterprise'],
        architectures: ['x64', 'ARM64'],
        languages: ['English (International)', 'English (United States)', 'Spanish', 'French', 'German', 'Arabic', 'Hindi', 'Japanese'],
        officialUrl: 'https://www.microsoft.com/software-download/windows11',
        approxSizeGB: 5.4,
        hasFileOver4GB: true,
        supportsPersistence: false,
        defaultLabel: 'CCCOMA_X64FRE_EN-US_DV9',
      },
      {
        version: '23H2 (Build 22631)',
        editions: ['Windows 11 Home/Pro/Edu'],
        architectures: ['x64'],
        languages: ['English (International)', 'English (United States)', 'Spanish', 'German'],
        officialUrl: 'https://www.microsoft.com/software-download/windows11',
        approxSizeGB: 6.2,
        hasFileOver4GB: true,
        supportsPersistence: false,
        defaultLabel: 'WIN11_23H2_X64',
      },
    ],
  },
  {
    id: 'win10',
    family: 'Windows 10',
    category: 'windows10',
    versions: [
      {
        version: '22H2 (Build 19045)',
        editions: ['Windows 10 Home/Pro/Edu'],
        architectures: ['x64', 'x86'],
        languages: ['English (International)', 'English (United States)', 'Spanish', 'French', 'German'],
        officialUrl: 'https://www.microsoft.com/software-download/windows10ISO',
        approxSizeGB: 5.7,
        hasFileOver4GB: true,
        supportsPersistence: false,
        defaultLabel: 'WIN10_22H2_X64',
      },
    ],
  },
  {
    id: 'ubuntu',
    family: 'Ubuntu',
    category: 'linux-ubuntu',
    versions: [
      {
        version: '24.04.1 LTS (Noble Numbat)',
        editions: ['Desktop', 'Server'],
        architectures: ['amd64', 'arm64'],
        languages: ['Multi-language'],
        officialUrl: 'https://ubuntu.com/download/desktop',
        approxSizeGB: 5.8,
        hasFileOver4GB: false,
        supportsPersistence: true,
        defaultLabel: 'Ubuntu 24.04.1 LTS amd64',
      },
      {
        version: '22.04.5 LTS (Jammy Jellyfish)',
        editions: ['Desktop', 'Server'],
        architectures: ['amd64'],
        languages: ['Multi-language'],
        officialUrl: 'https://releases.ubuntu.com/22.04/',
        approxSizeGB: 4.7,
        hasFileOver4GB: false,
        supportsPersistence: true,
        defaultLabel: 'Ubuntu 22.04.5 LTS amd64',
      },
    ],
  },
  {
    id: 'mint',
    family: 'Linux Mint',
    category: 'linux-ubuntu',
    versions: [
      {
        version: '22 (Wilma)',
        editions: ['Cinnamon', 'MATE', 'Xfce'],
        architectures: ['x86_64'],
        languages: ['Multi-language'],
        officialUrl: 'https://linuxmint.com/download.php',
        approxSizeGB: 2.7,
        hasFileOver4GB: false,
        supportsPersistence: true,
        defaultLabel: 'Linux Mint 22 Cinnamon',
      },
    ],
  },
  {
    id: 'debian',
    family: 'Debian',
    category: 'linux-debian',
    versions: [
      {
        version: '12.7 (Bookworm)',
        editions: ['Live GNOME', 'Netinst'],
        architectures: ['amd64', 'arm64'],
        languages: ['Multi-language'],
        officialUrl: 'https://www.debian.org/distrib/',
        approxSizeGB: 3.1,
        hasFileOver4GB: false,
        supportsPersistence: true,
        defaultLabel: 'Debian 12.7 Live',
      },
    ],
  },
  {
    id: 'fedora',
    family: 'Fedora',
    category: 'linux-fedora',
    versions: [
      {
        version: '41 Workstation',
        editions: ['Workstation Live', 'Server'],
        architectures: ['x86_64', 'aarch64'],
        languages: ['Multi-language'],
        officialUrl: 'https://fedoraproject.org/workstation/download',
        approxSizeGB: 2.3,
        hasFileOver4GB: false,
        supportsPersistence: false,
        defaultLabel: 'Fedora-WS-Live-41',
      },
    ],
  },
  {
    id: 'arch',
    family: 'Arch Linux',
    category: 'linux-arch',
    versions: [
      {
        version: 'Latest Rolling Release',
        editions: ['ISO Image'],
        architectures: ['x86_64'],
        languages: ['English'],
        officialUrl: 'https://archlinux.org/download/',
        approxSizeGB: 1.1,
        hasFileOver4GB: false,
        supportsPersistence: false,
        defaultLabel: 'ARCH_LINUX_X86_64',
      },
    ],
  },
  {
    id: 'kali',
    family: 'Kali Linux',
    category: 'linux-ubuntu',
    versions: [
      {
        version: '2024.3',
        editions: ['Live Boot', 'Installer'],
        architectures: ['amd64'],
        languages: ['Multi-language'],
        officialUrl: 'https://www.kali.org/get-kali/',
        approxSizeGB: 4.1,
        hasFileOver4GB: false,
        supportsPersistence: true,
        defaultLabel: 'Kali-Live-amd64',
      },
    ],
  },
  {
    id: 'gparted',
    family: 'GParted Live',
    category: 'linux-utility',
    versions: [
      {
        version: '1.6.0-10',
        editions: ['Live Rescue ISO'],
        architectures: ['amd64'],
        languages: ['Multi-language'],
        officialUrl: 'https://gparted.org/download.php',
        approxSizeGB: 0.56,
        hasFileOver4GB: false,
        supportsPersistence: false,
        defaultLabel: 'GParted-Live',
      },
    ],
  },
];

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  const val = bytes / Math.pow(k, i);
  return `${val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)} ${sizes[i]}`;
}

export function formatFileSystemLabel(fs: FileSystemType, isDefault: boolean): string {
  const names: Record<FileSystemType, string> = {
    FAT: 'FAT',
    FAT32: 'FAT32',
    LARGE_FAT32: 'Large FAT32',
    NTFS: 'NTFS',
    UDF: 'UDF',
    exFAT: 'exFAT',
    ReFS: 'ReFS',
    ext2: 'ext2',
    ext3: 'ext3',
    ext4: 'ext4',
  };
  return isDefault ? `${names[fs]} (Default)` : names[fs];
}

export function formatTargetSystemLabel(target: TargetSystem): string {
  switch (target) {
    case 'BIOS_OR_UEFI_CSM':
      return 'BIOS or UEFI-CSM';
    case 'UEFI_NON_CSM':
      return 'UEFI (non CSM)';
    case 'BIOS_AND_UEFI':
      return 'BIOS or UEFI';
  }
}

export function formatPartitionSchemeLabel(scheme: PartitionScheme): string {
  switch (scheme) {
    case 'MBR':
      return 'MBR';
    case 'GPT':
      return 'GPT';
    case 'SFD':
      return 'Super Floppy Disk';
  }
}

export function getAllowedFileSystems(
  deviceSizeBytes: number,
  bootSelection: BootSelectionId,
  iso: IsoMetadata | null,
  imageOption: RufusConfig['imageOption'],
): { fs: FileSystemType; isDefault: boolean }[] {
  const isLargeDrive = deviceSizeBytes > 32 * GB;
  const isWindowsIso =
    bootSelection === 'iso' &&
    iso &&
    (iso.category === 'windows11' || iso.category === 'windows10' || iso.category === 'windows8');

  if (isWindowsIso && imageOption === 'windows-to-go') {
    return [{ fs: 'NTFS', isDefault: true }];
  }

  if (isWindowsIso) {
    const options: { fs: FileSystemType; isDefault: boolean }[] = [
      { fs: 'NTFS', isDefault: true },
    ];
    if (isLargeDrive) {
      options.unshift({ fs: 'LARGE_FAT32', isDefault: false });
    } else {
      options.unshift({ fs: 'FAT32', isDefault: false });
    }
    return options;
  }

  if (bootSelection === 'freedos' || bootSelection === 'msdos') {
    return isLargeDrive
      ? [{ fs: 'LARGE_FAT32', isDefault: true }]
      : [
          { fs: 'FAT32', isDefault: true },
          ...(deviceSizeBytes <= 4 * GB ? [{ fs: 'FAT' as FileSystemType, isDefault: false }] : []),
        ];
  }

  if (bootSelection === 'uefi-ntfs') {
    return [{ fs: 'NTFS', isDefault: true }];
  }

  if (bootSelection === 'non-bootable') {
    return [
      { fs: isLargeDrive ? 'LARGE_FAT32' : 'FAT32', isDefault: !isLargeDrive },
      { fs: 'NTFS', isDefault: false },
      { fs: 'UDF', isDefault: false },
      { fs: 'exFAT', isDefault: isLargeDrive },
      { fs: 'ReFS', isDefault: false },
      { fs: 'ext2', isDefault: false },
      { fs: 'ext3', isDefault: false },
      { fs: 'ext4', isDefault: false },
    ];
  }

  // Standard Linux / generic ISO
  const fatOpt: FileSystemType = isLargeDrive ? 'LARGE_FAT32' : 'FAT32';
  return [
    { fs: fatOpt, isDefault: true },
    { fs: 'NTFS', isDefault: false },
  ];
}

export function getClusterSizesForFs(
  fs: FileSystemType,
  deviceSizeBytes: number,
): { bytes: number; label: string; isDefault: boolean }[] {
  let sizes: number[] = [];
  let defaultBytes = 4096;

  if (fs === 'FAT') {
    sizes = [8192, 16384, 32768, 65536];
    defaultBytes = 32768;
  } else if (fs === 'FAT32' || fs === 'LARGE_FAT32') {
    sizes = [4096, 8192, 16384, 32768, 65536];
    if (deviceSizeBytes <= 8 * GB) defaultBytes = 4096;
    else if (deviceSizeBytes <= 16 * GB) defaultBytes = 8192;
    else if (deviceSizeBytes <= 32 * GB) defaultBytes = 16384;
    else defaultBytes = 32768;
  } else if (fs === 'NTFS') {
    sizes = [512, 1024, 2048, 4096, 8192, 16384, 32768, 65536];
    defaultBytes = 4096;
  } else if (fs === 'exFAT') {
    sizes = [4096, 8192, 16384, 32768, 65536, 131072, 262144, 524288, 1048576, 2097152, 4194304];
    if (deviceSizeBytes <= 32 * GB) defaultBytes = 32768;
    else defaultBytes = 131072;
  } else if (fs === 'UDF') {
    sizes = [2048];
    defaultBytes = 2048;
  } else if (fs === 'ReFS') {
    sizes = [4096, 65536];
    defaultBytes = 4096;
  } else {
    // ext2 / ext3 / ext4
    sizes = [1024, 2048, 4096];
    defaultBytes = 4096;
  }

  return sizes.map((bytes) => {
    let label = '';
    if (bytes < 1024) label = `${bytes} bytes`;
    else if (bytes < 1024 * 1024) label = `${bytes / 1024} kilobytes`;
    else label = `${bytes / (1024 * 1024)} megabytes`;
    return {
      bytes,
      label: bytes === defaultBytes ? `${label} (Default)` : label,
      isDefault: bytes === defaultBytes,
    };
  });
}

export function sanitizeVolumeLabel(raw: string, fs: FileSystemType): string {
  if (fs === 'FAT' || fs === 'FAT32' || fs === 'LARGE_FAT32') {
    return raw.toUpperCase().replace(/[^A-Z0-9_\- ]/g, '').slice(0, 11);
  }
  if (fs === 'exFAT') return raw.slice(0, 15);
  if (fs === 'ext2' || fs === 'ext3' || fs === 'ext4') return raw.slice(0, 16);
  if (fs === 'UDF') return raw.slice(0, 30);
  return raw.slice(0, 32);
}

export function getVolumeLabelMaxLen(fs: FileSystemType): number {
  if (fs === 'FAT' || fs === 'FAT32' || fs === 'LARGE_FAT32') return 11;
  if (fs === 'exFAT') return 15;
  if (fs === 'ext2' || fs === 'ext3' || fs === 'ext4') return 16;
  if (fs === 'UDF') return 30;
  return 32;
}

export function buildPartitionMap(
  device: TargetDevice,
  config: RufusConfig,
  iso: IsoMetadata | null,
): PartitionSegment[] {
  const totalGB = device.sizeBytes / GB;
  const isoGB = config.bootSelection === 'iso' && iso ? Math.min(totalGB * 0.75, iso.sizeBytes / GB) : 0;
  const isWindows =
    config.bootSelection === 'iso' &&
    iso &&
    (iso.category === 'windows11' || iso.category === 'windows10' || iso.category === 'windows8');
  const needsUefiNtfs =
    config.fileSystem === 'NTFS' &&
    (config.targetSystem === 'UEFI_NON_CSM' || config.targetSystem === 'BIOS_AND_UEFI') &&
    config.bootSelection !== 'non-bootable';

  const segments: PartitionSegment[] = [];

  if (config.partitionScheme === 'GPT') {
    segments.push({
      id: 'gpt-primary',
      label: 'GPT Header',
      role: 'Protective MBR + Primary GPT Table',
      sizeLabel: '1 MB',
      percent: 4,
      colorClass: 'bg-slate-600 dark:bg-slate-500',
      formatTag: 'GPT',
    });
  } else if (config.partitionScheme === 'MBR') {
    segments.push({
      id: 'mbr-sector',
      label: 'MBR',
      role: 'Boot code + 4-entry partition table',
      sizeLabel: '1 MB',
      percent: 4,
      colorClass: 'bg-slate-600 dark:bg-slate-500',
      formatTag: 'MBR',
    });
  }

  if (isWindows && config.imageOption === 'windows-to-go' && config.partitionScheme === 'GPT') {
    segments.push({
      id: 'esp',
      label: 'ESP',
      role: 'EFI System Partition (Boot Manager)',
      sizeLabel: '260 MB',
      percent: 7,
      colorClass: 'bg-amber-600',
      formatTag: 'FAT32',
    });
    segments.push({
      id: 'msr',
      label: 'MSR',
      role: 'Microsoft Reserved Partition',
      sizeLabel: '128 MB',
      percent: 5,
      colorClass: 'bg-slate-500',
      formatTag: 'Raw',
    });
  }

  const persistenceGB =
    config.bootSelection === 'iso' && iso?.supportsPersistence ? Math.max(0, Math.min(config.persistenceGB, totalGB - isoGB - 0.5)) : 0;
  const mainLabel =
    config.volumeLabel.trim() ||
    (isWindows ? 'Windows' : config.bootSelection === 'non-bootable' ? 'DATA' : 'BOOTABLE');
  const fsDisplay = config.fileSystem === 'LARGE_FAT32' ? 'FAT32 (Large)' : config.fileSystem;

  const reservedPercent =
    (config.partitionScheme !== 'SFD' ? 4 : 0) +
    (config.partitionScheme === 'GPT' ? 4 : 0) +
    (needsUefiNtfs ? 6 : 0) +
    (isWindows && config.imageOption === 'windows-to-go' && config.partitionScheme === 'GPT' ? 12 : 0);

  const usableGB = Math.max(0.5, totalGB - (needsUefiNtfs ? 0.001 : 0) - persistenceGB);
  const availablePct = 100 - reservedPercent;
  const persistPct = persistenceGB > 0 ? Math.max(12, Math.round((persistenceGB / totalGB) * availablePct)) : 0;
  const mainPct = Math.max(20, availablePct - persistPct);

  segments.push({
    id: 'main-data',
    label: mainLabel,
    role:
      config.bootSelection === 'non-bootable'
        ? 'Primary formatted volume'
        : isWindows && config.imageOption === 'windows-to-go'
        ? 'Windows OS Volume'
        : `Bootable payload (${config.targetSystem === 'UEFI_NON_CSM' ? 'UEFI' : config.targetSystem === 'BIOS_AND_UEFI' ? 'BIOS + UEFI' : 'BIOS/UEFI-CSM'})`,
    sizeLabel: `${usableGB.toFixed(1)} GB`,
    percent: mainPct,
    colorClass: 'bg-[#1D5FD6]',
    formatTag: fsDisplay,
  });

  if (persistenceGB > 0) {
    segments.push({
      id: 'persistence',
      label: 'casper-rw',
      role: 'Linux persistent overlay partition',
      sizeLabel: `${persistenceGB.toFixed(1)} GB`,
      percent: persistPct,
      colorClass: 'bg-emerald-600',
      formatTag: 'ext3/ext4',
    });
  }

  if (needsUefiNtfs) {
    segments.push({
      id: 'uefi-ntfs',
      label: 'UEFI_NTFS',
      role: 'Helper FAT partition for UEFI NTFS boot',
      sizeLabel: '1 MB',
      percent: 6,
      colorClass: 'bg-amber-600',
      formatTag: 'FAT16',
    });
  }

  if (config.partitionScheme === 'GPT') {
    segments.push({
      id: 'gpt-backup',
      label: 'Backup GPT',
      role: 'Secondary redundant GPT header',
      sizeLabel: '1 MB',
      percent: 4,
      colorClass: 'bg-slate-600 dark:bg-slate-500',
      formatTag: 'GPT',
    });
  }

  return segments;
}

export function computeAdvisories(
  device: TargetDevice,
  config: RufusConfig,
  iso: IsoMetadata | null,
): Advisory[] {
  const list: Advisory[] = [];
  const isWindows =
    config.bootSelection === 'iso' &&
    iso &&
    (iso.category === 'windows11' || iso.category === 'windows10' || iso.category === 'windows8');

  if (config.bootSelection === 'iso' && !iso) {
    list.push({
      id: 'no-iso',
      severity: 'info',
      title: 'No ISO or disk image selected',
      detail: 'Select a local .iso/.img file or load a profile from Download ISO to inspect headers and verify checksums.',
    });
  }

  if (config.bootSelection === 'iso' && iso && iso.hasFileOver4GB && (config.fileSystem === 'FAT32' || config.fileSystem === 'LARGE_FAT32')) {
    list.push({
      id: 'fat32-limit',
      severity: 'error',
      title: 'File exceeds FAT32 4 GB limit',
      detail: 'Windows install.wim typically exceeds 4 GB. Switch File system to NTFS so Rufus adds the UEFI:NTFS helper automatically.',
    });
  }

  if (config.fileSystem === 'NTFS' && (config.targetSystem === 'UEFI_NON_CSM' || config.targetSystem === 'BIOS_AND_UEFI') && config.bootSelection !== 'non-bootable') {
    list.push({
      id: 'uefi-ntfs-note',
      severity: 'info',
      title: 'UEFI:NTFS bootloader will be added',
      detail: 'A 1 MB FAT16 partition is appended at the end of the drive so UEFI firmware can chainload NTFS volumes. Disable Secure Boot if prompted by older firmware.',
    });
  }

  if (config.partitionScheme === 'GPT' && config.targetSystem === 'UEFI_NON_CSM') {
    list.push({
      id: 'gpt-uefi',
      severity: 'info',
      title: 'GPT / UEFI (non CSM) selected',
      detail: 'Recommended for modern PCs (2015+) and Windows 11. Legacy BIOS-only motherboards cannot boot GPT drives without UEFI support.',
    });
  }

  if (config.partitionScheme === 'MBR' && config.targetSystem === 'BIOS_OR_UEFI_CSM') {
    list.push({
      id: 'mbr-csm',
      severity: 'info',
      title: 'MBR / BIOS or UEFI-CSM selected',
      detail: 'Compatible with legacy BIOS systems and UEFI machines with Compatibility Support Module (CSM) enabled.',
    });
  }

  if (device.sizeBytes > 32 * GB && config.fileSystem === 'LARGE_FAT32') {
    list.push({
      id: 'large-fat32',
      severity: 'warning',
      title: 'Drive larger than 32 GB formatted as Large FAT32',
      detail: 'Standard Windows Disk Management refuses to format FAT32 above 32 GB. BootForge follows Rufus Large FAT32 logic using 32 KB default clusters.',
    });
  }

  if (isWindows && iso?.category === 'windows11' && config.windowsUx.bypassHardwareChecks) {
    list.push({
      id: 'win11-bypass',
      severity: 'warning',
      title: 'Windows 11 requirement bypass enabled',
      detail: 'Generated autounattend.xml configures LabConfig registry keys to bypass TPM 2.0, Secure Boot, and 4 GB RAM checks during Setup.',
    });
  }

  if (config.bootSelection === 'iso' && iso && iso.sizeBytes > device.sizeBytes) {
    list.push({
      id: 'too-small',
      severity: 'error',
      title: 'Selected image is larger than target device',
      detail: `Image (${formatBytes(iso.sizeBytes)}) exceeds drive capacity (${formatBytes(device.sizeBytes)}). Choose a larger USB drive.`,
    });
  }

  if (config.checkBadBlocks) {
    list.push({
      id: 'bad-blocks',
      severity: 'warning',
      title: `Bad blocks check enabled (${config.badBlockPasses} ${config.badBlockPasses === 1 ? 'pass' : 'passes'})`,
      detail: 'Full sector read/write verification significantly increases total flashing time, especially on USB 2.0 flash drives.',
    });
  }

  return list;
}

export function getPresetConfig(
  preset: 'win11-uefi' | 'ubuntu-persist' | 'freedos-bios' | 'win-to-go',
  currentDevice: TargetDevice,
): { configPatch: Partial<RufusConfig>; isoPreset: IsoMetadata | null; label: string } {
  if (preset === 'win11-uefi') {
    return {
      label: 'Windows 11 (GPT / UEFI)',
      configPatch: {
        bootSelection: 'iso',
        imageOption: 'standard',
        partitionScheme: 'GPT',
        targetSystem: 'UEFI_NON_CSM',
        fileSystem: 'NTFS',
        clusterSizeBytes: 4096,
        volumeLabel: 'WIN11_24H2_X64',
        persistenceGB: 0,
      },
      isoPreset: {
        fileName: 'Win11_24H2_English_x64.iso',
        sizeBytes: 5.4 * GB,
        lastModified: Date.now(),
        isRealFile: false,
        format: 'Preset Profile',
        volumeId: 'CCCOMA_X64FRE_EN-US_DV9',
        systemId: 'UDF / Windows Boot',
        publisherId: 'Microsoft Corporation',
        preparerId: 'OSCDIMG 2.56',
        hasElTorito: true,
        hasMbrSignature: true,
        hasUdfDescriptor: true,
        hasDualBootHint: true,
        category: 'windows11',
        supportsPersistence: false,
        hasFileOver4GB: true,
        estimatedIsoType: 'Windows 11 Setup Image (Preset Profile)',
      },
    };
  }

  if (preset === 'ubuntu-persist') {
    const isLarge = currentDevice.sizeBytes > 32 * GB;
    return {
      label: 'Ubuntu 24.04 Live + Persistence',
      configPatch: {
        bootSelection: 'iso',
        imageOption: 'standard',
        partitionScheme: 'MBR',
        targetSystem: 'BIOS_OR_UEFI_CSM',
        fileSystem: isLarge ? 'LARGE_FAT32' : 'FAT32',
        clusterSizeBytes: isLarge ? 32768 : 16384,
        volumeLabel: 'UBUNTU_2404',
        persistenceGB: Math.min(8, Math.max(2, Math.floor(currentDevice.sizeBytes / GB / 4))),
        writeMode: 'iso',
      },
      isoPreset: {
        fileName: 'ubuntu-24.04.1-desktop-amd64.iso',
        sizeBytes: 5.8 * GB,
        lastModified: Date.now(),
        isRealFile: false,
        format: 'Preset Profile',
        volumeId: 'Ubuntu 24.04.1 LTS amd64',
        systemId: 'ISOLINUX / GRUB2 EFI',
        publisherId: 'Canonical Ltd.',
        preparerId: 'xorriso 1.5.6',
        hasElTorito: true,
        hasMbrSignature: true,
        hasUdfDescriptor: false,
        hasDualBootHint: true,
        category: 'linux-ubuntu',
        supportsPersistence: true,
        hasFileOver4GB: false,
        estimatedIsoType: 'Linux Live ISOHybrid (Preset Profile)',
      },
    };
  }

  if (preset === 'freedos-bios') {
    const isLarge = currentDevice.sizeBytes > 32 * GB;
    return {
      label: 'FreeDOS (MBR / Legacy BIOS)',
      configPatch: {
        bootSelection: 'freedos',
        partitionScheme: 'MBR',
        targetSystem: 'BIOS_OR_UEFI_CSM',
        fileSystem: isLarge ? 'LARGE_FAT32' : 'FAT32',
        clusterSizeBytes: isLarge ? 32768 : 16384,
        volumeLabel: 'FREEDOS',
        persistenceGB: 0,
      },
      isoPreset: null,
    };
  }

  // Windows To Go
  return {
    label: 'Windows To Go (GPT / NTFS)',
    configPatch: {
      bootSelection: 'iso',
      imageOption: 'windows-to-go',
      partitionScheme: 'GPT',
      targetSystem: 'UEFI_NON_CSM',
      fileSystem: 'NTFS',
      clusterSizeBytes: 4096,
      volumeLabel: 'WIN_TO_GO',
      persistenceGB: 0,
    },
    isoPreset: {
      fileName: 'Win11_24H2_English_x64.iso',
      sizeBytes: 5.4 * GB,
      lastModified: Date.now(),
      isRealFile: false,
      format: 'Preset Profile',
      volumeId: 'CCCOMA_X64FRE_EN-US_DV9',
      systemId: 'UDF / Windows Boot',
      publisherId: 'Microsoft Corporation',
      preparerId: 'OSCDIMG 2.56',
      hasElTorito: true,
      hasMbrSignature: true,
      hasUdfDescriptor: true,
      hasDualBootHint: true,
      category: 'windows11',
      supportsPersistence: false,
      hasFileOver4GB: true,
      estimatedIsoType: 'Windows 11 Setup Image (Preset Profile)',
    },
  };
}

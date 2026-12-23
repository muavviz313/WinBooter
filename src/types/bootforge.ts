export type BootSelectionId =
  | 'non-bootable'
  | 'iso'
  | 'freedos'
  | 'msdos'
  | 'syslinux-407'
  | 'syslinux-604'
  | 'reactos'
  | 'grub-212'
  | 'grub4dos'
  | 'uefi-ntfs';

export type PartitionScheme = 'MBR' | 'GPT' | 'SFD';

export type TargetSystem = 'BIOS_OR_UEFI_CSM' | 'UEFI_NON_CSM' | 'BIOS_AND_UEFI';

export type FileSystemType =
  | 'FAT'
  | 'FAT32'
  | 'LARGE_FAT32'
  | 'NTFS'
  | 'UDF'
  | 'exFAT'
  | 'ReFS'
  | 'ext2'
  | 'ext3'
  | 'ext4';

export type WindowsImageOption = 'standard' | 'windows-to-go';

export type WriteMode = 'iso' | 'dd';

export type BadBlockPasses = 1 | 2 | 3 | 4;

export type AppView = 'creator' | 'checksums' | 'export' | 'log';

export interface TargetDevice {
  id: string;
  label: string;
  sizeBytes: number;
  interfaceType: 'USB 3.2' | 'USB 3.1' | 'USB 3.0' | 'USB 2.0' | 'USB-C' | 'External HDD' | 'Mounted Folder';
  isHardDrive: boolean;
  devicePathUnix: string;
  devicePathWin: string;
  isConnectedFolder?: boolean;
  folderName?: string;
}

export type ImageCategory =
  | 'windows11'
  | 'windows10'
  | 'windows8'
  | 'linux-ubuntu'
  | 'linux-debian'
  | 'linux-fedora'
  | 'linux-arch'
  | 'linux-utility'
  | 'generic'
  | 'raw-disk';

export interface IsoMetadata {
  fileName: string;
  sizeBytes: number;
  lastModified: number;
  isRealFile: boolean;
  format: 'ISO 9660' | 'ISO 9660 + UDF' | 'Raw Disk Image' | 'Gzip Compressed Image' | 'VHD Image' | 'Preset Profile';
  volumeId: string;
  systemId: string;
  publisherId: string;
  preparerId: string;
  hasElTorito: boolean;
  hasMbrSignature: boolean;
  hasUdfDescriptor: boolean;
  hasDualBootHint: boolean;
  category: ImageCategory;
  supportsPersistence: boolean;
  hasFileOver4GB: boolean;
  estimatedIsoType: string;
  rawFile?: File;
}

export interface FileChecksums {
  fileName: string;
  sizeBytes: number;
  md5: string;
  sha1: string;
  sha256: string;
  computedAt: number;
  durationMs: number;
}

export interface WindowsUxOptions {
  bypassHardwareChecks: boolean;
  removeOnlineAccount: boolean;
  createLocalAccount: boolean;
  localUsername: string;
  setRegionalOptions: boolean;
  disableDataCollection: boolean;
  disableBitLocker: boolean;
}

export interface RufusConfig {
  deviceId: string;
  bootSelection: BootSelectionId;
  imageOption: WindowsImageOption;
  persistenceGB: number;
  partitionScheme: PartitionScheme;
  targetSystem: TargetSystem;
  listUsbHardDrives: boolean;
  oldBiosFixes: boolean;
  useRufusMbr: boolean;
  biosId: string;
  volumeLabel: string;
  fileSystem: FileSystemType;
  clusterSizeBytes: number;
  quickFormat: boolean;
  createExtendedLabel: boolean;
  checkBadBlocks: boolean;
  badBlockPasses: BadBlockPasses;
  writeMode: WriteMode;
  windowsUx: WindowsUxOptions;
}

export type LogLevel = 'info' | 'warning' | 'success' | 'error';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
}

export interface Advisory {
  id: string;
  severity: 'info' | 'warning' | 'error';
  title: string;
  detail: string;
}

export interface PartitionSegment {
  id: string;
  label: string;
  role: string;
  sizeLabel: string;
  percent: number;
  colorClass: string;
  formatTag: string;
}

export interface IsoDownloadEntry {
  id: string;
  family: string;
  category: ImageCategory;
  versions: {
    version: string;
    editions: string[];
    architectures: string[];
    languages: string[];
    officialUrl: string;
    approxSizeGB: number;
    hasFileOver4GB: boolean;
    supportsPersistence: boolean;
    defaultLabel: string;
  }[];
}

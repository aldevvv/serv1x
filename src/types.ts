export type AuthMethod = 'password' | 'key';

export interface VPSConfig {
  id: string;
  name: string;
  host: string;
  port: number;
  username: string;
  authMethod: AuthMethod;
  privateKeyPath?: string;
  encryptedPassword?: string;
  createdAt: string;
  lastConnected?: string;
}

export interface AppConfig {
  version: string;
  vpsList: VPSConfig[];
  settings: AppSettings;
}

export type ColorTheme = 'green' | 'cyan' | 'default';

export interface AppSettings {
  defaultPort: number;
  connectionTimeout: number;
  keepAliveInterval: number;
  strictHostKeyChecking: boolean;
  colorTheme: ColorTheme;
  showSocialLinks: boolean;
  compactMode: boolean;
  defaultUsername: string;
  defaultAuthMethod: 'password' | 'key';
  defaultKeyPath: string;
  keyId?: string;
}

export interface SecurityCheckResult {
  name: string;
  category: string;
  status: 'pass' | 'warn' | 'fail' | 'info';
  message: string;
  recommendation?: string;
  details?: string;
}

export interface SpeedtestResult {
  node: string;
  upload: string;
  download: string;
  latency: string;
}

export interface BenchmarkResult {
  system: {
    os: string;
    kernel: string;
    hostname: string;
    uptime: string;
    arch: string;
    virt: string;
    tcpCC: string;
    loadAvg: string;
  };
  cpu: {
    model: string;
    cores: number;
    freq: string;
    cache: string;
  };
  memory: {
    total: string;
    used: string;
    free: string;
    swap: string;
    swapUsed: string;
  };
  disk: {
    total: string;
    used: string;
    free: string;
    usedPercent: string;
    inodesUsed: string;
  };
  ioSpeed: {
    test1: string;
    test2: string;
    test3: string;
    average: string;
  };
  network: {
    ipv4: string;
    ipv6: string;
    provider: string;
    region: string;
    location: string;
  };
  speedtest: SpeedtestResult[];
  meta: {
    timestamp: string;
    duration: string;
  };
}

export type Screen =
  | 'main'
  | 'add-vps'
  | 'edit-vps'
  | 'vps-list'
  | 'vps-detail'
  | 'ssh-connect'
  | 'quick-connect'
  | 'security-check'
  | 'benchmark'
  | 'guide'
  | 'settings';

export interface MenuItem {
  label: string;
  value: Screen | string;
  description?: string;
}

export interface CommandResult {
  stdout: string;
  stderr: string;
  code: number | null;
}

export const DEFAULT_CONFIG: AppConfig = {
  version: '1.0.0',
  vpsList: [],
  settings: {
    defaultPort: 22,
    connectionTimeout: 60000,
    keepAliveInterval: 5000,
    strictHostKeyChecking: true,
    colorTheme: 'green',
    showSocialLinks: true,
    compactMode: false,
    defaultUsername: 'root',
    defaultAuthMethod: 'password',
    defaultKeyPath: '~/.ssh/id_rsa',
  },
};

export const SECURITY_PORTS = [21, 22, 23, 25, 80, 443, 3306, 5432, 6379, 27017];

export const TIMING = {
  PULSE_INTERVAL_MS: 800,
  MESSAGE_DISPLAY_MS: 2000,
  RETRY_DELAY_MS: 1000,
} as const;

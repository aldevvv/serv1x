import Conf from 'conf';
import argon2 from 'argon2';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { homedir } from 'os';
import { join, dirname } from 'path';
import { existsSync, readFileSync, writeFileSync, mkdirSync, chmodSync } from 'fs';
import type { AppConfig, VPSConfig } from './types.js';

// Encryption constants
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const SALT_LENGTH = 16;
const MASTER_KEY_LENGTH = 32;

// Config directory and master key path
const CONFIG_DIR = join(homedir(), '.config', 'serv1x');
const MASTER_KEY_PATH = join(CONFIG_DIR, '.masterkey');

/**
 * Gets or creates the master key for encryption.
 * The master key is a random 32-byte value stored with 600 permissions.
 * This is much more secure than deriving from predictable machine values.
 * 
 * SECURITY: Master key file has 600 permissions (owner read/write only)
 */
function getMasterKey(): Buffer {
  // Ensure config directory exists with secure permissions
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  }
  
  // Check if master key exists
  if (existsSync(MASTER_KEY_PATH)) {
    try {
      const keyHex = readFileSync(MASTER_KEY_PATH, 'utf8').trim();
      const key = Buffer.from(keyHex, 'hex');
      if (key.length === MASTER_KEY_LENGTH) {
        return key;
      }
      // Invalid key length, regenerate
      console.warn('\n⚠️  Security Notice: The master encryption key has an invalid length and will be regenerated.\n   Previously stored passwords may need to be re-entered.\n');
    } catch {
      // Corrupted key file, regenerate
      console.warn('\n⚠️  Security Notice: The master encryption key file appears to be corrupted and will be regenerated.\n   Previously stored passwords may need to be re-entered.\n');
    }
  }
  
  // Generate new master key
  const newKey = randomBytes(MASTER_KEY_LENGTH);
  
  // Write with secure permissions (600 = owner read/write only)
  writeFileSync(MASTER_KEY_PATH, newKey.toString('hex'), { mode: 0o600 });
  
  // Double-check permissions (some systems might ignore mode in writeFileSync)
  try {
    chmodSync(MASTER_KEY_PATH, 0o600);
  } catch {
    // Ignore chmod errors on systems that don't support it
  }
  
  return newKey;
}

/**
 * Derives encryption key using Argon2id with the secure master key.
 * Argon2id is resistant to both side-channel and GPU attacks.
 * 
 * The master key provides the secret, salt provides uniqueness per encryption.
 */
async function deriveKey(salt: Buffer): Promise<Buffer> {
  const masterKey = getMasterKey();
  
  return argon2.hash(masterKey, {
    salt,
    type: argon2.argon2id,
    memoryCost: 65536,      // 64 MB
    timeCost: 3,            // 3 iterations
    parallelism: 4,
    hashLength: 32,
    raw: true,
  });
}

/**
 * Encrypts sensitive data using AES-256-GCM with Argon2id key derivation
 */
export async function encrypt(text: string): Promise<string> {
  if (!text) return '';
  
  const salt = randomBytes(SALT_LENGTH);
  const iv = randomBytes(IV_LENGTH);
  const key = await deriveKey(salt);
  
  const cipher = createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  
  // Format: salt:iv:authTag:encryptedData (all hex)
  return `${salt.toString('hex')}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Custom error class for decryption failures.
 * Allows callers to distinguish between empty data and actual failures.
 */
export class DecryptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DecryptionError';
  }
}

/**
 * Decrypts sensitive data.
 * 
 * SECURITY: Throws DecryptionError on failure instead of returning empty string.
 * This ensures tampering or corruption is detected rather than silently ignored.
 * 
 * @throws {DecryptionError} If decryption fails (data may be corrupted or tampered)
 */
export async function decrypt(encryptedText: string): Promise<string> {
  if (!encryptedText) return '';
  
  try {
    const parts = encryptedText.split(':');
    if (parts.length !== 4) {
      throw new DecryptionError(
        'The encrypted data structure is invalid. The data should contain exactly 4 components ' +
        '(salt, IV, auth tag, and ciphertext). This may indicate data corruption or tampering.'
      );
    }
    
    const [saltHex, ivHex, authTagHex, encrypted] = parts;
    
    // Validate hex strings
    if (!/^[a-fA-F0-9]+$/.test(saltHex) || 
        !/^[a-fA-F0-9]+$/.test(ivHex) || 
        !/^[a-fA-F0-9]+$/.test(authTagHex) ||
        !/^[a-fA-F0-9]+$/.test(encrypted)) {
      throw new DecryptionError(
        'The encrypted data contains invalid characters. All encryption components must be valid hexadecimal strings. ' +
        'This may indicate that the configuration file has been manually edited or corrupted.'
      );
    }
    
    const salt = Buffer.from(saltHex, 'hex');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const key = await deriveKey(salt);
    
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    // Re-throw DecryptionError as-is
    if (error instanceof DecryptionError) {
      throw error;
    }
    // Wrap other errors (authentication failures, etc.)
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new DecryptionError(
      `Unable to decrypt the sensitive data. Technical details: ${message}. ` +
      `This typically occurs when the encryption key has changed (e.g., after reinstalling the application) ` +
      `or if the data has been corrupted or tampered with. You may need to re-enter your credentials.`
    );
  }
}

/** Config store instance */
const store = new Conf<AppConfig>({
  projectName: 'serv1x',
  projectVersion: '1.0.0',
  defaults: {
    version: '1.0.0',
    vpsList: [],
    settings: {
      // Connection Settings
      defaultPort: 22,
      connectionTimeout: 60000,
      keepAliveInterval: 5000,
      
      // Security Settings
      strictHostKeyChecking: true,
      
      // Display Settings
      colorTheme: 'green',
      showSocialLinks: true,
      compactMode: false,
      
      // Default Values
      defaultUsername: 'root',
      defaultAuthMethod: 'password',
      defaultKeyPath: '~/.ssh/id_rsa',
    },
  },
});

/**
 * Ensures config file and directory have secure permissions.
 * Config file: 600 (owner read/write only)
 * Config directory: 700 (owner full access only)
 * 
 * SECURITY: Prevents other users on the system from reading encrypted passwords.
 */
function secureConfigPermissions(): void {
  try {
    const configPath = store.path;
    const configDir = dirname(configPath);
    
    // Secure the directory (700)
    if (existsSync(configDir)) {
      chmodSync(configDir, 0o700);
    }
    
    // Secure the config file (600)
    if (existsSync(configPath)) {
      chmodSync(configPath, 0o600);
    }
  } catch {
    // Ignore permission errors on systems that don't support chmod
    // (e.g., Windows without WSL)
  }
}

// Apply secure permissions on startup
secureConfigPermissions();

/** Validation result type */
interface ValidationResult {
  valid: boolean;
  error?: string;
  type?: 'ipv4' | 'ipv6' | 'hostname';
}

/**
 * Validates an IPv4 address.
 * Each octet must be 0-255, no leading zeros (except for 0 itself).
 */
function isValidIPv4(ip: string): boolean {
  const ipv4Pattern = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  const match = ip.match(ipv4Pattern);
  
  if (!match) return false;
  
  // Check each octet is 0-255 and no invalid leading zeros
  for (let i = 1; i <= 4; i++) {
    const octet = match[i];
    const num = parseInt(octet, 10);
    
    // Check range
    if (num < 0 || num > 255) return false;
    
    // Check for invalid leading zeros (e.g., "01", "001" but "0" is valid)
    if (octet.length > 1 && octet.startsWith('0')) return false;
  }
  
  return true;
}

/**
 * Validates an IPv6 address (simplified check).
 */
function isValidIPv6(ip: string): boolean {
  // Basic IPv6 pattern - supports full and compressed formats
  const ipv6Pattern = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^([0-9a-fA-F]{1,4}:){1,7}:$|^([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}$|^([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}$|^([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}$|^([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}$|^([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}$|^[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})$|^:((:[0-9a-fA-F]{1,4}){1,7}|:)$|^::$/;
  return ipv6Pattern.test(ip);
}

/**
 * Validates a hostname according to RFC 1035 and RFC 1123.
 * 
 * Rules:
 * - Pure numeric strings are NOT valid hostnames (could be confused with IP)
 * - Single-label hostnames (like "localhost") must contain at least one letter
 * - Multi-label hostnames must have a valid TLD (letters only, 2+ chars)
 */
function isValidHostname(hostname: string): boolean {
  // Max length check
  if (hostname.length > 253) return false;
  
  // Reject pure numeric strings - these are not valid hostnames
  // (they look like incomplete IPs or port numbers)
  if (/^\d+$/.test(hostname)) return false;
  
  // Split into labels
  const labels = hostname.split('.');
  
  // Must have at least one label
  if (labels.length === 0) return false;
  
  // Single label hostname (like "localhost")
  if (labels.length === 1) {
    const label = labels[0];
    
    // Single-label must contain at least one letter
    // This prevents "4288" or "123" being valid
    if (!/[a-zA-Z]/.test(label)) return false;
    
    // Must be 1-63 chars, start/end with alphanumeric
    if (label.length === 0 || label.length > 63) return false;
    if (!/^[a-zA-Z0-9]/.test(label)) return false;
    if (!/[a-zA-Z0-9]$/.test(label)) return false;
    if (!/^[a-zA-Z0-9-]+$/.test(label)) return false;
    
    return true;
  }
  
  // Multi-label hostname (like "server.example.com")
  // TLD must be letters only, at least 2 chars
  const tld = labels[labels.length - 1];
  if (tld.length < 2 || !/^[a-zA-Z]+$/.test(tld)) {
    return false;
  }
  
  for (const label of labels) {
    // Each label: 1-63 chars
    if (label.length === 0 || label.length > 63) return false;
    
    // Must start with letter or digit (RFC 1123 allows digit start)
    if (!/^[a-zA-Z0-9]/.test(label)) return false;
    
    // Must end with letter or digit
    if (!/[a-zA-Z0-9]$/.test(label)) return false;
    
    // Can only contain letters, digits, and hyphens
    if (!/^[a-zA-Z0-9-]+$/.test(label)) return false;
    
    // Cannot have consecutive hyphens at positions 2-3 (IDN rule)
    if (label.length >= 4 && label[2] === '-' && label[3] === '-') {
      // Exception: xn-- is valid (punycode)
      if (!label.toLowerCase().startsWith('xn--')) return false;
    }
  }
  
  return true;
}

/**
 * Validates a host string as either an IP address or hostname.
 * Exported for use in components.
 * 
 * @param host - The host string to validate
 * @returns ValidationResult with valid status, error message, and detected type
 */
export function validateHostOrIP(host: string): ValidationResult {
  if (!host || !host.trim()) {
    return {
      valid: false,
      error: 'Please provide a hostname or IP address.',
    };
  }
  
  const trimmed = host.trim();
  
  // Check length
  if (trimmed.length > 253) {
    return {
      valid: false,
      error: `The hostname "${trimmed.substring(0, 30)}..." exceeds the maximum allowed length of 253 characters.`,
    };
  }
  
  // Check for IPv4
  if (isValidIPv4(trimmed)) {
    return { valid: true, type: 'ipv4' };
  }
  
  // Check for IPv6 (with or without brackets)
  const ipv6 = trimmed.startsWith('[') && trimmed.endsWith(']') 
    ? trimmed.slice(1, -1) 
    : trimmed;
  if (isValidIPv6(ipv6)) {
    return { valid: true, type: 'ipv6' };
  }
  
  // Check for valid hostname
  if (isValidHostname(trimmed)) {
    return { valid: true, type: 'hostname' };
  }
  
  // Determine what's wrong for better error message
  // Check if it looks like a malformed IP
  if (/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      error: `"${trimmed}" is not a valid IP address or hostname. ` +
        `An IPv4 address should be in the format "192.168.1.100" (four numbers separated by dots). ` +
        `A hostname should be like "server.example.com".`,
    };
  }
  
  if (/^[\d.]+$/.test(trimmed)) {
    return {
      valid: false,
      error: `"${trimmed}" is not a valid IPv4 address. ` +
        `Each number must be between 0 and 255 (e.g., "192.168.1.100"). ` +
        `Please check for typos or extra/missing dots.`,
    };
  }
  
  // Generic invalid format
  return {
    valid: false,
    error: `"${trimmed}" is not a valid hostname or IP address. ` +
      `Hostnames can only contain letters, numbers, hyphens, and dots. ` +
      `They must start and end with a letter or number. ` +
      `Example: "server.example.com" or "192.168.1.100".`,
  };
}

/**
 * Validates VPS input data.
 * 
 * SECURITY: Validates length limits to prevent DoS attacks via extremely long inputs.
 * Validates format to prevent injection attacks.
 */
function validateVPSInput(vps: Partial<VPSConfig>): void {
  // Name validation
  if (!vps.name?.trim()) {
    throw new Error(
      'Please provide a name for this server. The name helps you identify this server in the list ' +
      'and can be anything descriptive like "Production Web Server" or "Dev Database".'
    );
  }
  if (vps.name.length > 50) {
    throw new Error(
      `The server name "${vps.name.substring(0, 20)}..." is too long. ` +
      `Please use a shorter name with 50 characters or fewer to ensure it displays properly in the interface.`
    );
  }
  
  // Host validation
  if (!vps.host?.trim()) {
    throw new Error(
      'Please provide the hostname or IP address of the server you want to connect to. ' +
      'This can be a domain name (e.g., "server.example.com") or an IP address (e.g., "192.168.1.100").'
    );
  }
  
  const host = vps.host.trim();
  
  // Validate using the exported function
  const hostValidation = validateHostOrIP(host);
  if (!hostValidation.valid) {
    throw new Error(hostValidation.error!);
  }
  
  // Username validation
  if (vps.username && vps.username.length > 32) {
    throw new Error(
      `The username "${vps.username.substring(0, 15)}..." is too long. ` +
      `Most systems limit usernames to 32 characters. Please verify the username is correct.`
    );
  }
  if (!vps.username?.trim()) {
    throw new Error(
      'Please provide the SSH username for this server. This is typically "root" for administrative access, ' +
      'or a regular user account like "ubuntu", "admin", or your personal username.'
    );
  }
  
  // SECURITY: Prevent command injection via username
  // Only allow POSIX-compliant usernames
  const dangerousChars = /[;&|`$(){}[\]<>!#'"\\]/;
  if (dangerousChars.test(vps.username)) {
    throw new Error(
      'The username contains characters that are not allowed for security reasons. ' +
      'Usernames should only contain letters, numbers, underscores (_), and hyphens (-).'
    );
  }
  
  const validUsernamePattern = /^[a-z_][a-z0-9_-]*[$]?$/i;
  if (!validUsernamePattern.test(vps.username.trim())) {
    throw new Error(
      'The username format is not valid. Usernames must start with a letter or underscore, ' +
      'and can only contain letters, numbers, underscores, and hyphens.'
    );
  }
  if (vps.port && (vps.port < 1 || vps.port > 65535)) {
    throw new Error(
      `The port number ${vps.port} is invalid. Port numbers must be between 1 and 65535. ` +
      `The standard SSH port is 22, but your server may be configured to use a different port for security.`
    );
  }
}

/**
 * Configuration manager singleton
 */
export const configManager = {
  /** Get all VPS configurations */
  getVPSList(): VPSConfig[] {
    return store.get('vpsList', []);
  },

  /** Get single VPS by ID */
  getVPS(id: string): VPSConfig | undefined {
    const list = this.getVPSList();
    return list.find((vps) => vps.id === id);
  },

  /** Add new VPS with encrypted password */
  async addVPS(vps: Omit<VPSConfig, 'id' | 'createdAt'> & { password?: string }): Promise<VPSConfig> {
    const list = this.getVPSList();
    
    validateVPSInput(vps);
    
    // Check for duplicate names (case-insensitive)
    const nameLower = vps.name.toLowerCase();
    if (list.some((v) => v.name.toLowerCase() === nameLower)) {
      throw new Error(
        `A server with the name "${vps.name}" already exists in your configuration. ` +
        `Please choose a different name to avoid confusion, or edit the existing server instead.`
      );
    }
    
    // Encrypt password if provided
    let encryptedPassword: string | undefined;
    if (vps.password) {
      encryptedPassword = await encrypt(vps.password);
    }
    
    const newVPS: VPSConfig = {
      id: randomBytes(8).toString('hex'),
      name: vps.name.trim(),
      host: vps.host.trim(),
      port: vps.port || 22,
      username: vps.username.trim(),
      authMethod: vps.authMethod,
      privateKeyPath: vps.privateKeyPath?.trim(),
      encryptedPassword,
      createdAt: new Date().toISOString(),
    };
    
    list.push(newVPS);
    store.set('vpsList', list);
    
    return newVPS;
  },

  /** Update VPS */
  async updateVPS(id: string, updates: Partial<VPSConfig> & { password?: string }): Promise<VPSConfig | null> {
    const list = this.getVPSList();
    const index = list.findIndex((vps) => vps.id === id);
    
    if (index === -1) return null;
    
    // Don't allow changing id or createdAt
    const { id: _, createdAt: __, password, ...safeUpdates } = updates;
    
    // Encrypt new password if provided
    if (password) {
      safeUpdates.encryptedPassword = await encrypt(password);
    }
    
    list[index] = { ...list[index], ...safeUpdates };
    store.set('vpsList', list);
    
    return list[index];
  },

  /** Delete VPS */
  deleteVPS(id: string): boolean {
    const list = this.getVPSList();
    const filtered = list.filter((vps) => vps.id !== id);
    
    if (filtered.length === list.length) return false;
    
    store.set('vpsList', filtered);
    return true;
  },

  /** Update last connected timestamp */
  updateLastConnected(id: string): void {
    const list = this.getVPSList();
    const index = list.findIndex((vps) => vps.id === id);
    if (index !== -1) {
      list[index].lastConnected = new Date().toISOString();
      store.set('vpsList', list);
    }
  },

  /** Get decrypted password for VPS */
  async getPassword(id: string): Promise<string> {
    const vps = this.getVPS(id);
    if (!vps?.encryptedPassword) return '';
    return decrypt(vps.encryptedPassword);
  },

  /** Get app settings - merges with defaults to ensure all fields exist */
  getSettings(): AppConfig['settings'] {
    const defaults: AppConfig['settings'] = {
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
    };
    const stored = store.get('settings') || {};
    return { ...defaults, ...stored };
  },

  /** Update settings */
  updateSettings(settings: Partial<AppConfig['settings']>): void {
    const current = this.getSettings();
    store.set('settings', { ...current, ...settings });
  },

  /** Get config file path */
  getConfigPath(): string {
    return store.path;
  },

  /**
   * Validate private key path exists and is within allowed directories.
   * 
   * SECURITY: Prevents path traversal attacks by restricting key paths
   * to ~/.ssh, ~/.config/serv1x, or /etc/ssh directories only.
   */
  validateKeyPath(keyPath: string): boolean {
    if (!keyPath) return false;
    if (keyPath.length > 4096) return false; // Prevent DoS via very long paths
    
    const fullPath = this.resolveKeyPath(keyPath);
    
    // Normalize to resolve .. and . components
    const normalizedPath = join(fullPath);
    const sep = process.platform === 'win32' ? '\\' : '/';
    
    // Define allowed directories for private keys (cross-platform)
    const allowedPrefixes = [
      join(homedir(), '.ssh'),
      join(homedir(), '.config', 'serv1x'),
    ];
    
    // Add platform-specific paths
    if (process.platform === 'win32') {
      // Windows: Also allow ProgramData\ssh (OpenSSH default)
      allowedPrefixes.push(join(process.env.ProgramData || 'C:\\ProgramData', 'ssh'));
    } else {
      // Unix: /etc/ssh
      allowedPrefixes.push('/etc/ssh');
    }
    
    // Check if path is within allowed directories
    const isAllowed = allowedPrefixes.some(prefix => 
      normalizedPath.startsWith(prefix + sep) || normalizedPath === prefix
    );
    
    if (!isAllowed) {
      // Log attempt for security auditing (but don't expose full path)
      const allowedDirs = process.platform === 'win32'
        ? '   • %USERPROFILE%\\.ssh\\\n   • %USERPROFILE%\\.config\\serv1x\\\n   • %ProgramData%\\ssh\\'
        : '   • ~/.ssh/\n   • ~/.config/serv1x/\n   • /etc/ssh/';
      
      console.warn(
        '\n⚠️  Security Notice: The specified private key path is outside the allowed directories.\n' +
        '   For security reasons, private keys must be located in one of these directories:\n' +
        allowedDirs + '\n'
      );
      return false;
    }
    
    // Check file exists
    return existsSync(normalizedPath);
  },

  /** Resolve key path (expand ~) */
  resolveKeyPath(keyPath: string): string {
    return keyPath.startsWith('~') 
      ? join(homedir(), keyPath.slice(1)) 
      : keyPath;
  },

  /** 
   * Read private key file.
   * Returns null if file cannot be read (doesn't exist, no permissions, etc.)
   */
  readPrivateKey(keyPath: string): string | null {
    try {
      const fullPath = this.resolveKeyPath(keyPath);
      return readFileSync(fullPath, 'utf8');
    } catch {
      // File read failed - could be missing, permission denied, etc.
      // Caller should handle null return appropriately
      return null;
    }
  },

  /** Reset settings to defaults */
  resetSettings(): void {
    store.set('settings', {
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
    });
  },

  /** Clear all data (VPS list and settings) */
  clearAllData(): void {
    store.clear();
  },

  /**
   * Export config as JSON string (SAFE - excludes sensitive data).
   * Encrypted passwords are stripped to prevent offline brute-force attacks.
   * 
   * SECURITY: Never include encrypted passwords in exports.
   * If the export file is shared or leaked, passwords cannot be cracked.
   */
  exportConfig(): string {
    // Strip sensitive fields from VPS list
    const safeVpsList = this.getVPSList().map(vps => {
      // Destructure to remove sensitive fields
      const { encryptedPassword, ...safeVps } = vps;
      return safeVps;
    });
    
    return JSON.stringify({
      vpsList: safeVpsList,
      settings: this.getSettings(),
      _exportInfo: {
        exportedAt: new Date().toISOString(),
        note: 'Passwords are not included in exports for security. Re-enter passwords after import.',
      },
    }, null, 2);
  },
};

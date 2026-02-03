import { NodeSSH } from 'node-ssh';
import { spawn } from 'child_process';
import net from 'net';
import * as pty from 'node-pty';
import { homedir } from 'os';
import { join } from 'path';
import { existsSync, mkdirSync, unlinkSync, readFileSync } from 'fs';
import { configManager, decrypt, DecryptionError } from './config.js';
import { TIMING } from './types.js';
import type { VPSConfig, SecurityCheckResult, BenchmarkResult, CommandResult } from './types.js';

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  greenBright: '\x1b[92m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  redBright: '\x1b[91m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgRed: '\x1b[41m',
};

/**
 * Display a modern, styled host key warning message.
 * This is shown when SSH detects a changed host key (potential MITM attack).
 */
export function displayHostKeyWarning(host: string, port: number): void {
  const c = colors;
  const knownHostsPath = getKnownHostsPath();
  
  console.log(`
${c.greenBright}${c.bold}╔══════════════════════════════════════════════════════════════════════════════╗${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}   ${c.greenBright}███████╗${c.reset} ${c.greenBright}███████╗${c.reset} ${c.greenBright} ██████╗${c.reset} ${c.greenBright}██╗   ██╗${c.reset} ${c.greenBright}██████╗${c.reset} ${c.greenBright}██╗${c.reset} ${c.greenBright}████████╗${c.reset} ${c.greenBright}██╗   ██╗${c.reset}   ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}   ${c.greenBright}██╔════╝${c.reset} ${c.greenBright}██╔════╝${c.reset} ${c.greenBright}██╔════╝${c.reset} ${c.greenBright}██║   ██║${c.reset} ${c.greenBright}██╔══██╗${c.reset} ${c.greenBright}██║${c.reset} ${c.greenBright}╚══██╔══╝${c.reset} ${c.greenBright}╚██╗ ██╔╝${c.reset}   ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}   ${c.greenBright}███████╗${c.reset} ${c.greenBright}█████╗${c.reset}   ${c.greenBright}██║${c.reset}      ${c.greenBright}██║   ██║${c.reset} ${c.greenBright}██████╔╝${c.reset} ${c.greenBright}██║${c.reset} ${c.greenBright}   ██║${c.reset}    ${c.greenBright} ╚████╔╝${c.reset}    ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}   ${c.greenBright}╚════██║${c.reset} ${c.greenBright}██╔══╝${c.reset}   ${c.greenBright}██║${c.reset}      ${c.greenBright}██║   ██║${c.reset} ${c.greenBright}██╔══██╗${c.reset} ${c.greenBright}██║${c.reset} ${c.greenBright}   ██║${c.reset}    ${c.greenBright}  ╚██╔╝${c.reset}     ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}   ${c.greenBright}███████║${c.reset} ${c.greenBright}███████╗${c.reset} ${c.greenBright}╚██████╗${c.reset} ${c.greenBright}╚██████╔╝${c.reset} ${c.greenBright}██║  ██║${c.reset} ${c.greenBright}██║${c.reset} ${c.greenBright}   ██║${c.reset}    ${c.greenBright}   ██║${c.reset}      ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}   ${c.greenBright}╚══════╝${c.reset} ${c.greenBright}╚══════╝${c.reset}  ${c.greenBright}╚═════╝${c.reset}  ${c.greenBright}╚═════╝${c.reset}  ${c.greenBright}╚═╝  ╚═╝${c.reset} ${c.greenBright}╚═╝${c.reset} ${c.greenBright}   ╚═╝${c.reset}    ${c.greenBright}   ╚═╝${c.reset}      ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}                          ${c.dim}HOST KEY VERIFICATION FAILED${c.reset}                         ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}╠══════════════════════════════════════════════════════════════════════════════╣${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.greenBright}⚠  WARNING:${c.reset} The host key for this server has changed!                     ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.white}This could indicate:${c.reset}                                                       ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.greenBright}•${c.reset} Someone may be intercepting your connection ${c.dim}(Man-in-the-Middle)${c.reset}        ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.greenBright}•${c.reset} The server was reinstalled or its SSH keys were regenerated            ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.greenBright}•${c.reset} You're connecting to a different server than expected                  ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}╠══════════════════════════════════════════════════════════════════════════════╣${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.greenBright}Connection Details:${c.reset}                                                         ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.dim}Host:${c.reset} ${c.greenBright}${host}:${port}${c.reset}${' '.repeat(Math.max(0, 56 - host.length - String(port).length))}${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}╠══════════════════════════════════════════════════════════════════════════════╣${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.greenBright}If you trust this server and want to connect:${c.reset}                             ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.dim}1. Remove the old key:${c.reset}                                                     ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}     ${c.greenBright}ssh-keygen -R ${host}${c.reset}${' '.repeat(Math.max(0, 45 - host.length))}${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.dim}2. Or delete the serv1x known_hosts file:${c.reset}                                  ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}     ${c.greenBright}rm ${knownHostsPath}${c.reset}${' '.repeat(Math.max(0, 50 - knownHostsPath.length))}${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}  ${c.dim}3. Then try connecting again.${c.reset}                                               ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}║${c.reset}                                                                              ${c.greenBright}${c.bold}║${c.reset}
${c.greenBright}${c.bold}╚══════════════════════════════════════════════════════════════════════════════╝${c.reset}
`);
}

/**
 * Display a styled message for first-time connection.
 * This is shown when connecting to a new server for the first time.
 */
export function displayNewHostMessage(host: string, port: number): void {
  const c = colors;
  
  console.log(`
${c.greenBright}${c.bold}┌──────────────────────────────────────────────────────────────┐${c.reset}
${c.greenBright}${c.bold}│${c.reset}  ${c.greenBright}🔐 New Server Connection${c.reset}                                    ${c.greenBright}${c.bold}│${c.reset}
${c.greenBright}${c.bold}├──────────────────────────────────────────────────────────────┤${c.reset}
${c.greenBright}${c.bold}│${c.reset}                                                              ${c.greenBright}${c.bold}│${c.reset}
${c.greenBright}${c.bold}│${c.reset}  ${c.white}Connecting to:${c.reset} ${c.greenBright}${host}:${port}${c.reset}${' '.repeat(Math.max(0, 35 - host.length - String(port).length))}${c.greenBright}${c.bold}│${c.reset}
${c.greenBright}${c.bold}│${c.reset}                                                              ${c.greenBright}${c.bold}│${c.reset}
${c.greenBright}${c.bold}│${c.reset}  ${c.dim}This is your first time connecting to this server.${c.reset}          ${c.greenBright}${c.bold}│${c.reset}
${c.greenBright}${c.bold}│${c.reset}  ${c.dim}The server's host key will be saved for future verification.${c.reset}${c.greenBright}${c.bold}│${c.reset}
${c.greenBright}${c.bold}│${c.reset}                                                              ${c.greenBright}${c.bold}│${c.reset}
${c.greenBright}${c.bold}└──────────────────────────────────────────────────────────────┘${c.reset}
`);
}

/**
 * Creates SSH connection to VPS with keepalive and retry.
 * 
 * SECURITY: Password is cleared from memory after connection is established
 * to minimize the window where it exists in plaintext. Note that JavaScript
 * cannot guarantee secure memory wiping - for high-security environments,
 * prefer SSH key authentication over passwords.
 */
export async function createSSHConnection(vps: VPSConfig, retries = 2): Promise<NodeSSH> {
  const ssh = new NodeSSH();
  const settings = configManager.getSettings();
  
  const connectConfig: Parameters<typeof ssh.connect>[0] = {
    host: vps.host,
    port: vps.port,
    username: vps.username,
    readyTimeout: settings.connectionTimeout,
    keepaliveInterval: settings.keepAliveInterval,
    keepaliveCountMax: 5,
  };
  
  // Track if we used password auth (for cleanup)
  let usedPasswordAuth = false;
  
  if (vps.authMethod === 'key' && vps.privateKeyPath) {
    const keyPath = configManager.resolveKeyPath(vps.privateKeyPath);
    const privateKey = configManager.readPrivateKey(vps.privateKeyPath);
    if (!privateKey) {
      throw new Error(
        `Unable to read the SSH private key file. Please verify that the file exists at '${keyPath}' ` +
        `and that you have the necessary read permissions. If the file was recently created, ensure it has the correct permissions (typically 600).`
      );
    }
    connectConfig.privateKey = privateKey;
    connectConfig.agent = process.env.SSH_AUTH_SOCK;
  } else if (vps.encryptedPassword) {
    try {
      connectConfig.password = await decrypt(vps.encryptedPassword);
      usedPasswordAuth = true;
    } catch (error) {
      if (error instanceof DecryptionError) {
        throw new Error(
          `Unable to decrypt the stored password for server "${vps.name}". This may indicate that the configuration file ` +
          `has been corrupted, modified externally, or the encryption key has changed. Please try re-entering the password ` +
          `for this server, or delete and re-add the server configuration.`
        );
      }
      throw error;
    }
  } else {
    throw new Error(
      `No authentication method has been configured for this server. Please configure either a password ` +
      `or an SSH private key to establish the connection. You can update the server settings from the VPS management menu.`
    );
  }
  
  // Retry logic
  let lastError: Error | null = null;
  try {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        await ssh.connect(connectConfig);
        ssh.connection?.setMaxListeners(50);
        return ssh;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt < retries) {
          await new Promise(r => setTimeout(r, TIMING.RETRY_DELAY_MS));
        }
      }
    }
  } finally {
    // SECURITY: Clear password from config object to minimize memory exposure
    // Note: This doesn't guarantee the string is removed from heap, but reduces exposure
    if (usedPasswordAuth && connectConfig.password) {
      connectConfig.password = undefined;
    }
    if (connectConfig.privateKey) {
      connectConfig.privateKey = undefined;
    }
  }
  
  throw lastError || new Error('Connection failed');
}

/**
 * Executes command on remote VPS with timeout
 */
export async function executeCommand(ssh: NodeSSH, command: string, timeoutMs: number = 60000): Promise<CommandResult> {
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Command timeout')), timeoutMs);
    });
    
    const resultPromise = ssh.execCommand(command, { cwd: '/' });
    const result = await Promise.race([resultPromise, timeoutPromise]);
    
    return {
      stdout: result.stdout,
      stderr: result.stderr,
      code: result.code,
    };
  } catch (error) {
    return {
      stdout: '',
      stderr: error instanceof Error ? error.message : 'Unknown error',
      code: 1,
    };
  }
}

/**
 * Opens interactive SSH session in terminal
 */
export async function openSSHTerminal(vps: VPSConfig): Promise<void> {
  // Clear terminal before starting SSH session
  console.clear();
  
  const settings = configManager.getSettings();
  const strictHostKey = settings.strictHostKeyChecking ? 'yes' : 'no';
  const knownHostsFile = getKnownHostsPath();
  
  // If password auth with saved password, use PTY to inject password
  if (vps.authMethod === 'password' && vps.encryptedPassword) {
    try {
      const password = await decrypt(vps.encryptedPassword);
      if (password) {
        // Use PTY-based SSH with auto password injection
        openSSHWithPassword(vps.host, vps.port, vps.username, password, undefined);
        return;
      }
    } catch {
      // Decryption failed, fall back to interactive prompt
      console.log('Note: Could not decrypt saved password. You will be prompted for password.\n');
    }
  }
  
  // Regular SSH spawn (will prompt for password if needed, or use key)
  const sshArgs = [
    '-o', `StrictHostKeyChecking=${strictHostKey}`,
    '-o', `UserKnownHostsFile=${knownHostsFile}`,
    '-p', String(vps.port),
    `${vps.username}@${vps.host}`,
  ];
  
  if (vps.authMethod === 'key' && vps.privateKeyPath) {
    const keyPath = configManager.resolveKeyPath(vps.privateKeyPath);
    sshArgs.unshift('-i', keyPath);
  }
  
  // Use PTY for better control and host key error detection
  const ptyProcess = pty.spawn('ssh', sshArgs, {
    name: 'xterm-256color',
    cols: process.stdout.columns || 80,
    rows: process.stdout.rows || 24,
    cwd: process.env.HOME,
    env: process.env as { [key: string]: string },
  });
  
  let outputBuffer = '';
  let hostKeyErrorDetected = false;
  
  ptyProcess.onData((data) => {
    outputBuffer += data;
    
    // Detect host key verification failure
    if (!hostKeyErrorDetected && (
      outputBuffer.includes('REMOTE HOST IDENTIFICATION HAS CHANGED') ||
      outputBuffer.includes('Host key verification failed') ||
      outputBuffer.includes('WARNING: POSSIBLE DNS SPOOFING DETECTED')
    )) {
      hostKeyErrorDetected = true;
      console.clear();
      displayHostKeyWarning(vps.host, vps.port);
      ptyProcess.kill();
      return;
    }
    
    // Normal output
    process.stdout.write(data);
  });
  
  // Handle user input
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.on('data', (data) => {
    ptyProcess.write(data.toString());
  });
  
  // Handle terminal resize
  process.stdout.on('resize', () => {
    ptyProcess.resize(
      process.stdout.columns || 80,
      process.stdout.rows || 24
    );
  });
  
  // Handle PTY exit
  ptyProcess.onExit(({ exitCode }) => {
    process.stdin.setRawMode(false);
    process.stdin.pause();
    
    // Check for host key error by exit code (255 usually indicates SSH error)
    if (exitCode === 255 && !hostKeyErrorDetected) {
      // Check if it was likely a host key issue
      if (outputBuffer.includes('host key') || outputBuffer.includes('known_hosts')) {
        displayHostKeyWarning(vps.host, vps.port);
      }
    }
    
    if (!hostKeyErrorDetected && exitCode !== 0) {
      console.log(`\nSSH session ended with code ${exitCode}`);
    }
    
    process.exit(exitCode);
  });
}

/**
 * Opens interactive SSH session with password authentication using PTY
 * This allows us to inject the password programmatically
 */
/**
 * Gets the known_hosts file path for SSH connections.
 * Uses serv1x-specific known_hosts to avoid polluting user's SSH config.
 */
function getKnownHostsPath(): string {
  const sshDir = join(homedir(), '.config', 'serv1x');
  const knownHosts = join(sshDir, 'known_hosts');
  
  // Ensure directory exists with secure permissions
  if (!existsSync(sshDir)) {
    mkdirSync(sshDir, { recursive: true, mode: 0o700 });
  }
  
  return knownHosts;
}

export function openSSHWithPassword(
  host: string,
  port: number,
  username: string,
  password: string,
  privateKeyPath?: string
): void {
  // Clear terminal before starting SSH session
  console.clear();
  
  const settings = configManager.getSettings();
  const strictHostKey = settings.strictHostKeyChecking ? 'yes' : 'no';
  const knownHostsFile = getKnownHostsPath();
  
  const sshArgs = [
    '-o', `StrictHostKeyChecking=${strictHostKey}`,
    '-o', `UserKnownHostsFile=${knownHostsFile}`,
    '-p', String(port),
    `${username}@${host}`,
  ];
  
  // If key path is provided, use key auth
  if (privateKeyPath) {
    const keyPath = configManager.resolveKeyPath(privateKeyPath);
    sshArgs.unshift('-i', keyPath);
  }
  
  // Create PTY for interactive session
  const ptyProcess = pty.spawn('ssh', sshArgs, {
    name: 'xterm-256color',
    cols: process.stdout.columns || 80,
    rows: process.stdout.rows || 24,
    cwd: process.env.HOME,
    env: process.env as { [key: string]: string },
  });
  
  let passwordSent = false;
  let outputBuffer = '';
  let hostKeyErrorDetected = false;
  
  // Handle data from PTY
  ptyProcess.onData((data) => {
    outputBuffer += data;
    
    // Detect host key verification failure
    if (!hostKeyErrorDetected && (
      outputBuffer.includes('REMOTE HOST IDENTIFICATION HAS CHANGED') ||
      outputBuffer.includes('Host key verification failed') ||
      outputBuffer.includes('WARNING: POSSIBLE DNS SPOOFING DETECTED')
    )) {
      hostKeyErrorDetected = true;
      console.clear();
      displayHostKeyWarning(host, port);
      // Clear password from memory
      password = '';
      ptyProcess.kill();
      return;
    }
    
    // Check for password prompt and inject password
    if (!passwordSent && !privateKeyPath && data.toLowerCase().includes('password')) {
      passwordSent = true;
      // Small delay to ensure prompt is ready
      setTimeout(() => {
        ptyProcess.write(password + '\r');
      }, 100);
      return; // Don't show password prompt
    }
    
    process.stdout.write(data);
  });
  
  // Handle user input
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.on('data', (data) => {
    ptyProcess.write(data.toString());
  });
  
  // Handle terminal resize
  process.stdout.on('resize', () => {
    ptyProcess.resize(
      process.stdout.columns || 80,
      process.stdout.rows || 24
    );
  });
  
  // Handle PTY exit
  ptyProcess.onExit(({ exitCode }) => {
    // Clear password from memory
    password = '';
    
    process.stdin.setRawMode(false);
    process.stdin.pause();
    
    if (!hostKeyErrorDetected && exitCode !== 0) {
      console.log(`\nSSH session ended with code ${exitCode}`);
    }
    
    process.exit(exitCode);
  });
}

/** Connectivity check result */
export interface ConnectivityResult {
  online: boolean;
  error?: string;
}

/**
 * Check if VPS is reachable (basic connectivity test)
 */
export async function checkConnectivity(host: string, port: number = 22): Promise<ConnectivityResult> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    
    socket.setTimeout(5000);
    
    socket.on('connect', () => {
      socket.destroy();
      resolve({ online: true });
    });
    
    socket.on('timeout', () => {
      socket.destroy();
      resolve({ online: false, error: 'Connection timeout' });
    });
    
    socket.on('error', (err: NodeJS.ErrnoException) => {
      socket.destroy();
      let errorMsg = "Can't reach host";
      if (err.code === 'ECONNREFUSED') {
        errorMsg = 'Connection refused';
      } else if (err.code === 'ENOTFOUND') {
        errorMsg = 'Host not found';
      } else if (err.code === 'ENETUNREACH') {
        errorMsg = 'Network unreachable';
      } else if (err.code === 'EHOSTUNREACH') {
        errorMsg = 'Host unreachable';
      }
      resolve({ online: false, error: errorMsg });
    });
    
    socket.connect(port, host);
  });
}



/** 
 * Supported operating systems for security checks.
 * 
 * Linux Distributions:
 * - debian: Debian, Ubuntu, Linux Mint, Pop!_OS, Kali, Raspberry Pi OS
 * - rhel: RHEL, CentOS, Fedora, Rocky Linux, AlmaLinux, Oracle Linux
 * - alpine: Alpine Linux
 * - arch: Arch Linux, Manjaro, EndeavourOS
 * - suse: openSUSE, SLES
 * 
 * Other Operating Systems:
 * - macos: macOS (Darwin)
 * - windows: Windows Server, Windows with OpenSSH
 * - freebsd: FreeBSD, OpenBSD, NetBSD
 * - unknown: Unrecognized platform
 */
type Platform = 
  | 'debian' 
  | 'rhel' 
  | 'alpine' 
  | 'arch'
  | 'suse'
  | 'macos' 
  | 'windows' 
  | 'freebsd'
  | 'unknown';

/** Platform detection result with additional metadata */
interface PlatformInfo {
  platform: Platform;
  displayName: string;
  packageManager: string | null;
}

/**
 * Detect the operating system of the remote system.
 * Supports Linux distributions, macOS, Windows, and BSD variants.
 * This allows using the correct commands and package manager syntax.
 */
async function detectPlatform(ssh: NodeSSH): Promise<Platform> {
  try {
    // First, check the kernel/OS type using uname
    const unameResult = await executeCommand(ssh, 'uname -s 2>/dev/null', 5000);
    const uname = unameResult.stdout.trim().toLowerCase();
    
    // macOS detection
    if (uname === 'darwin') {
      return 'macos';
    }
    
    // FreeBSD/OpenBSD/NetBSD detection
    if (uname.includes('bsd')) {
      return 'freebsd';
    }
    
    // Windows detection (via PowerShell or cmd)
    if (uname === '' || unameResult.code !== 0) {
      // uname failed - might be Windows
      const winResult = await executeCommand(ssh, 'ver 2>nul || echo notwindows', 5000);
      if (winResult.stdout.toLowerCase().includes('windows') || 
          winResult.stdout.toLowerCase().includes('microsoft')) {
        return 'windows';
      }
      
      // Try PowerShell
      const psResult = await executeCommand(ssh, 'powershell -Command "$env:OS" 2>$null', 5000);
      if (psResult.stdout.toLowerCase().includes('windows')) {
        return 'windows';
      }
    }
    
    // Linux distribution detection
    if (uname === 'linux') {
      const osRelease = await executeCommand(ssh, 
        'cat /etc/os-release 2>/dev/null || cat /etc/redhat-release 2>/dev/null || cat /etc/issue 2>/dev/null', 
        5000
      );
      const output = osRelease.stdout.toLowerCase();
      
      // Debian-based
      if (output.includes('debian') || output.includes('ubuntu') || 
          output.includes('mint') || output.includes('pop!_os') ||
          output.includes('kali') || output.includes('raspbian') ||
          output.includes('elementary') || output.includes('zorin')) {
        return 'debian';
      }
      
      // RHEL-based
      if (output.includes('rhel') || output.includes('red hat') ||
          output.includes('centos') || output.includes('fedora') || 
          output.includes('rocky') || output.includes('alma') || 
          output.includes('oracle linux') || output.includes('amazon linux')) {
        return 'rhel';
      }
      
      // Alpine
      if (output.includes('alpine')) {
        return 'alpine';
      }
      
      // Arch-based
      if (output.includes('arch') || output.includes('manjaro') || 
          output.includes('endeavour') || output.includes('garuda')) {
        return 'arch';
      }
      
      // SUSE-based
      if (output.includes('suse') || output.includes('opensuse') || output.includes('sles')) {
        return 'suse';
      }
    }
    
    return 'unknown';
  } catch {
    // Failed to detect platform - might be connectivity issue or restricted shell
    return 'unknown';
  }
}

/**
 * Get human-readable platform information including display name and package manager.
 */
function getPlatformInfo(platform: Platform): PlatformInfo {
  const info: Record<Platform, PlatformInfo> = {
    debian: { platform: 'debian', displayName: 'Debian/Ubuntu', packageManager: 'apt' },
    rhel: { platform: 'rhel', displayName: 'RHEL/CentOS', packageManager: 'yum/dnf' },
    alpine: { platform: 'alpine', displayName: 'Alpine Linux', packageManager: 'apk' },
    arch: { platform: 'arch', displayName: 'Arch Linux', packageManager: 'pacman' },
    suse: { platform: 'suse', displayName: 'openSUSE/SLES', packageManager: 'zypper' },
    macos: { platform: 'macos', displayName: 'macOS', packageManager: 'brew' },
    windows: { platform: 'windows', displayName: 'Windows', packageManager: 'winget/choco' },
    freebsd: { platform: 'freebsd', displayName: 'FreeBSD', packageManager: 'pkg' },
    unknown: { platform: 'unknown', displayName: 'Unknown', packageManager: null },
  };
  return info[platform];
}

/** Progress callback type for security checks */
export type SecurityProgressCallback = (step: string) => void;

/**
 * Run comprehensive security audit on VPS.
 * 
 * NOTE: Security checks are primarily designed for Linux servers.
 * Platform detection ensures correct commands are used for Debian/Ubuntu,
 * RHEL/CentOS, and Alpine systems. Unknown platforms will still work
 * but some checks may return incomplete results.
 */
export async function runSecurityChecks(ssh: NodeSSH, onProgress?: SecurityProgressCallback, sshPort?: number): Promise<SecurityCheckResult[]> {
  const results: SecurityCheckResult[] = [];
  const progress = (step: string) => onProgress?.(step);
  
  // Detect platform for platform-specific checks
  progress('Detecting platform...');
  const platform = await detectPlatform(ssh);
  
  // SSH Configuration
  progress('SSH Configuration');
  results.push(await checkSSHRootLogin(ssh));
  results.push(await checkSSHPasswordAuth(ssh));
  results.push(await checkSSHPort(ssh, sshPort));
  results.push(await checkSSHProtocol(ssh));
  
  // Authentication & Access
  progress('Authentication & Access');
  results.push(await checkFail2Ban(ssh));
  results.push(await checkSudoConfig(ssh));
  
  // Network Security
  progress('Network Security');
  results.push(await checkFirewall(ssh));
  results.push(await checkOpenPorts(ssh));
  
  // System Security
  progress('System Security');
  results.push(await checkSecurityUpdates(ssh, platform));
  results.push(await checkUnattendedUpgrades(ssh, platform));
  results.push(await checkAppArmor(ssh));
  
  // File System
  progress('File System Security');
  results.push(await checkTmpPermissions(ssh));
  results.push(await checkHomePermissions(ssh));
  
  progress('Complete');
  return results;
}

async function checkSSHRootLogin(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const result = await executeCommand(ssh, 
    "grep -E '^PermitRootLogin' /etc/ssh/sshd_config 2>/dev/null | tail -1 | awk '{print $2}'"
  );
  const value = result.stdout.trim().toLowerCase();
  
  if (value === 'no') {
    return { 
      name: 'Root Login', 
      category: 'SSH Configuration',
      status: 'pass', 
      message: 'Root login is completely disabled',
    };
  } else if (value === 'prohibit-password' || value === 'without-password') {
    return { 
      name: 'Root Login', 
      category: 'SSH Configuration',
      status: 'pass', 
      message: 'Root login allowed only with SSH key',
    };
  }
  return { 
    name: 'Root Login', 
    category: 'SSH Configuration',
    status: 'fail', 
    message: 'Root login with password is enabled',
    recommendation: 'Set "PermitRootLogin no" in /etc/ssh/sshd_config',
  };
}

async function checkSSHPasswordAuth(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const result = await executeCommand(ssh,
    "grep -iE '^\\s*PasswordAuthentication' /etc/ssh/sshd_config 2>/dev/null | tail -1 | awk '{print tolower($2)}'"
  );
  const value = result.stdout.trim();
  
  if (value === 'no') {
    return { 
      name: 'Password', 
      category: 'SSH Configuration',
      status: 'pass', 
      message: 'Disabled (key-only access)',
    };
  }
  if (value === 'yes' || value === '') {
    return { 
      name: 'Password', 
      category: 'SSH Configuration',
      status: 'warn', 
      message: 'Enabled (less secure)',
      recommendation: 'Set PasswordAuthentication no in sshd_config',
    };
  }
  return { 
    name: 'Password', 
    category: 'SSH Configuration',
    status: 'info', 
    message: value ? `Set to: ${value}` : 'Using system default',
  };
}

async function checkSSHPort(ssh: NodeSSH, actualPort?: number): Promise<SecurityCheckResult> {
  // Use the actual connected port if provided, otherwise detect
  let port = actualPort?.toString() || '';
  
  if (!port) {
    const result = await executeCommand(ssh,
      "ss -tuln 2>/dev/null | grep LISTEN | grep ':22 ' | wc -l"
    );
    port = parseInt(result.stdout.trim()) > 0 ? '22' : 'non-standard';
  }
  
  if (port !== '22') {
    return { 
      name: 'SSH Port', 
      category: 'SSH Configuration',
      status: 'pass', 
      message: `Non-standard port (${port})`,
    };
  }
  return { 
    name: 'SSH Port', 
    category: 'SSH Configuration',
    status: 'info', 
    message: 'Default port 22',
    recommendation: 'Consider changing to non-standard port',
  };
}

async function checkSSHProtocol(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const result = await executeCommand(ssh, "ssh -V 2>&1 | grep -oE 'OpenSSH_[0-9]+\\.[0-9]+'");
  const version = result.stdout.trim();
  
  if (version) {
    const majorVersion = parseFloat(version.replace('OpenSSH_', ''));
    if (majorVersion >= 8.0) {
      return { 
        name: 'SSH Version', 
        category: 'SSH Configuration',
        status: 'pass', 
        message: `${version} - Modern and secure`,
      };
    } else if (majorVersion >= 7.0) {
      return { 
        name: 'SSH Version', 
        category: 'SSH Configuration',
        status: 'info', 
        message: `${version} - Acceptable`,
        recommendation: 'Consider upgrading to OpenSSH 8.x+',
      };
    }
    return { 
      name: 'SSH Version', 
      category: 'SSH Configuration',
      status: 'warn', 
      message: `${version} - Outdated`,
      recommendation: 'Upgrade to OpenSSH 8.x or higher',
    };
  }
  return { name: 'SSH Version', category: 'SSH Configuration', status: 'info', message: 'Could not determine version' };
}

async function checkFail2Ban(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const status = await executeCommand(ssh, "systemctl is-active fail2ban 2>/dev/null");
  const jails = await executeCommand(ssh, "fail2ban-client status 2>/dev/null | grep 'Jail list' | cut -d: -f2 | xargs");
  
  if (status.stdout.trim() === 'active') {
    return { 
      name: 'Fail2Ban', 
      category: 'Authentication & Access',
      status: 'pass', 
      message: 'Active - Protecting against brute-force',
      details: jails.stdout.trim() ? `Jails: ${jails.stdout.trim()}` : undefined,
    };
  }
  return { 
    name: 'Fail2Ban', 
    category: 'Authentication & Access',
    status: 'warn', 
    message: 'Not running',
    recommendation: 'Install with: apt install fail2ban',
  };
}

async function checkSudoConfig(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const nopasswd = await executeCommand(ssh, "grep -rE '^[^#]*NOPASSWD' /etc/sudoers /etc/sudoers.d/ 2>/dev/null | wc -l");
  const count = parseInt(nopasswd.stdout.trim()) || 0;
  
  if (count === 0) {
    return { 
      name: 'Sudo', 
      category: 'Authentication & Access',
      status: 'pass', 
      message: 'No passwordless sudo rules found',
    };
  }
  return { 
    name: 'Sudo', 
    category: 'Authentication & Access',
    status: 'warn', 
    message: `${count} NOPASSWD rule(s) detected`,
    recommendation: 'Review /etc/sudoers for unnecessary NOPASSWD entries',
  };
}

async function checkFirewall(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const ufw = await executeCommand(ssh, "ufw status 2>/dev/null | head -1");
  const iptables = await executeCommand(ssh, "iptables -L INPUT -n 2>/dev/null | grep -cE '(ACCEPT|DROP|REJECT)' || echo 0");
  
  if (ufw.stdout.toLowerCase().includes('status: active')) {
    return { 
      name: 'Firewall', 
      category: 'Network Security',
      status: 'pass', 
      message: 'UFW is active',
    };
  }
  
  const rules = parseInt(iptables.stdout.trim()) || 0;
  if (rules > 3) {
    return { 
      name: 'Firewall', 
      category: 'Network Security',
      status: 'pass', 
      message: `iptables configured (${rules} rules)`,
    };
  }
  
  return { 
    name: 'Firewall', 
    category: 'Network Security',
    status: 'fail', 
    message: 'No active firewall detected',
    recommendation: 'Enable UFW: ufw enable && ufw allow ssh',
  };
}

async function checkOpenPorts(ssh: NodeSSH): Promise<SecurityCheckResult> {
  // Same command that works in VPS Detail
  const result = await executeCommand(ssh,
    "ss -tuln 2>/dev/null | grep LISTEN | awk '{print $5}' | grep -oE '[0-9]+$' | sort -nu | head -20"
  );
  
  const portsRaw = result.stdout.trim();
  const portList = portsRaw ? portsRaw.split('\n').map(p => parseInt(p.trim())).filter(p => !isNaN(p) && p > 0) : [];
  const ports = [...new Set(portList)].sort((a, b) => a - b);
  
  const riskyPorts: Record<number, string> = {
    21: 'FTP', 23: 'Telnet', 25: 'SMTP', 110: 'POP3', 143: 'IMAP',
    3389: 'RDP', 5900: 'VNC', 6379: 'Redis', 27017: 'MongoDB'
  };
  
  const exposed = ports.filter(p => riskyPorts[p]);
  const portsStr = ports.join(', ');
  
  if (exposed.length > 0) {
    return {
      name: 'Open Ports',
      category: 'Network Security',
      status: 'warn',
      message: `Risky: ${exposed.map(p => `${p}/${riskyPorts[p]}`).join(', ')}`,
      recommendation: 'Restrict via firewall or disable unused services',
      details: `All: ${portsStr}`,
    };
  }
  
  if (ports.length === 0) {
    return {
      name: 'Open Ports',
      category: 'Network Security',
      status: 'info',
      message: 'No listening ports detected',
    };
  }
  
  return {
    name: 'Open Ports',
    category: 'Network Security',
    status: 'pass',
    message: `${ports.length} ports (${portsStr})`,
  };
}

async function checkSecurityUpdates(ssh: NodeSSH, platform: Platform): Promise<SecurityCheckResult> {
  // Platform-specific commands for checking security updates
  const commands: Record<Platform, { check: string; recommendation: string } | null> = {
    debian: {
      check: "apt list --upgradable 2>/dev/null | grep -cE 'security|Security' || echo 0",
      recommendation: 'Run: sudo apt update && sudo apt upgrade',
    },
    rhel: {
      check: "yum check-update --security 2>/dev/null | grep -c '^[a-zA-Z]' || dnf check-update --security 2>/dev/null | grep -c '^[a-zA-Z]' || echo 0",
      recommendation: 'Run: sudo yum update --security (or dnf)',
    },
    alpine: {
      check: "apk version -l '<' 2>/dev/null | wc -l || echo 0",
      recommendation: 'Run: sudo apk update && sudo apk upgrade',
    },
    arch: {
      check: "checkupdates 2>/dev/null | wc -l || pacman -Qu 2>/dev/null | wc -l || echo 0",
      recommendation: 'Run: sudo pacman -Syu',
    },
    suse: {
      check: "zypper list-patches --category security 2>/dev/null | grep -c 'needed' || echo 0",
      recommendation: 'Run: sudo zypper patch',
    },
    macos: {
      check: "softwareupdate -l 2>/dev/null | grep -c 'recommended' || echo 0",
      recommendation: 'Run: softwareupdate -ia (or use System Preferences)',
    },
    windows: {
      check: "powershell -Command \"(New-Object -ComObject Microsoft.Update.Session).CreateUpdateSearcher().Search('IsInstalled=0').Updates.Count\" 2>$null || echo 0",
      recommendation: 'Run Windows Update or: Install-WindowsUpdate (PSWindowsUpdate)',
    },
    freebsd: {
      check: "pkg audit -F 2>/dev/null | grep -c 'is affected' || echo 0",
      recommendation: 'Run: sudo pkg update && sudo pkg upgrade',
    },
    unknown: null, // Will use fallback logic
  };
  
  const cmd = commands[platform];
  
  // Handle unsupported platforms
  if (!cmd) {
    return {
      name: 'Updates',
      category: 'System Security',
      status: 'info',
      message: 'Update check not available for this platform',
      recommendation: 'Manually verify your system is up to date',
    };
  }
  
  const result = await executeCommand(ssh, cmd.check);
  const count = parseInt(result.stdout.trim()) || 0;
  
  if (count === 0 || (platform === 'rhel' && count <= 1)) {
    return { 
      name: 'Updates', 
      category: 'System Security', 
      status: 'pass', 
      message: 'All security patches installed',
    };
  }
  
  return { 
    name: 'Updates', 
    category: 'System Security', 
    status: 'warn', 
    message: `${count} security update(s) pending`,
    recommendation: cmd.recommendation,
  };
}

async function checkUnattendedUpgrades(ssh: NodeSSH, platform: Platform): Promise<SecurityCheckResult> {
  // Platform-specific commands for checking auto-updates
  const commands: Record<Platform, { check: string; install: string } | null> = {
    debian: {
      check: "systemctl is-enabled unattended-upgrades 2>/dev/null || dpkg -l 2>/dev/null | grep -q unattended-upgrades && echo 'installed'",
      install: 'Run: sudo apt install unattended-upgrades && sudo dpkg-reconfigure unattended-upgrades',
    },
    rhel: {
      check: "systemctl is-enabled dnf-automatic 2>/dev/null || systemctl is-enabled yum-cron 2>/dev/null",
      install: 'Run: sudo yum install yum-cron && sudo systemctl enable yum-cron',
    },
    alpine: {
      check: "crontab -l 2>/dev/null | grep -q 'apk upgrade' && echo 'enabled'",
      install: 'Add to crontab: 0 4 * * * apk update && apk upgrade',
    },
    arch: {
      check: "systemctl is-enabled pamac-daemon 2>/dev/null || pacman -Qs pamac 2>/dev/null | grep -q pamac && echo 'installed'",
      install: 'Install pamac or configure pacman hooks for auto-updates',
    },
    suse: {
      check: "systemctl is-enabled yast-online-update 2>/dev/null",
      install: 'Configure via YaST > Online Update Configuration',
    },
    macos: {
      check: "defaults read /Library/Preferences/com.apple.SoftwareUpdate AutomaticCheckEnabled 2>/dev/null | grep -q 1 && echo 'enabled'",
      install: 'Enable in System Preferences > Software Update > Automatic Updates',
    },
    windows: {
      check: "powershell -Command \"(New-Object -ComObject Microsoft.Update.AutoUpdate).EnableService()\" 2>$null; echo 'checked'",
      install: 'Enable Windows Update in Settings > Update & Security',
    },
    freebsd: {
      check: "grep -q 'freebsd-update cron' /etc/crontab 2>/dev/null && echo 'enabled'",
      install: 'Add to crontab: @daily root freebsd-update cron',
    },
    unknown: null, // Will use fallback
  };
  
  const cmd = commands[platform];
  
  // Handle unsupported platforms
  if (!cmd) {
    return {
      name: 'Auto Updates',
      category: 'System Security',
      status: 'info',
      message: 'Auto-update check not available for this platform',
      recommendation: 'Configure automatic updates manually for your system',
    };
  }
  
  const result = await executeCommand(ssh, cmd.check);
  
  if (result.stdout.includes('enabled') || result.stdout.includes('installed')) {
    return { name: 'Auto Updates', category: 'System Security', status: 'pass', message: 'Automatic security updates enabled' };
  }
  return { 
    name: 'Auto Updates', 
    category: 'System Security', 
    status: 'info', 
    message: 'Automatic updates not configured',
    recommendation: cmd.install,
  };
}

async function checkAppArmor(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const aa = await executeCommand(ssh, "aa-status --enabled 2>/dev/null && echo 'enabled'");
  const selinux = await executeCommand(ssh, "getenforce 2>/dev/null");
  
  if (aa.stdout.includes('enabled')) {
    return { name: 'AppArmor', category: 'System Security', status: 'pass', message: 'AppArmor is enforcing policies' };
  }
  if (selinux.stdout.toLowerCase().includes('enforcing')) {
    return { name: 'SELinux', category: 'System Security', status: 'pass', message: 'SELinux is enforcing' };
  }
  if (selinux.stdout.toLowerCase().includes('permissive')) {
    return { 
      name: 'SELinux', 
      category: 'System Security', 
      status: 'warn', 
      message: 'SELinux in permissive mode',
      recommendation: 'Set to enforcing: setenforce 1',
    };
  }
  return { name: 'MAC Security', category: 'System Security', status: 'info', message: 'No AppArmor/SELinux detected' };
}

async function checkTmpPermissions(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const result = await executeCommand(ssh, "mount | grep ' /tmp ' | grep -E '(noexec|nosuid)'");
  
  if (result.stdout.includes('noexec') && result.stdout.includes('nosuid')) {
    return { name: '/tmp Mount', category: 'File System Security', status: 'pass', message: 'Secured with noexec,nosuid' };
  }
  return { 
    name: '/tmp Mount', 
    category: 'File System Security', 
    status: 'info', 
    message: 'No execution restrictions on /tmp',
    recommendation: 'Mount /tmp with noexec,nosuid options',
  };
}

async function checkHomePermissions(ssh: NodeSSH): Promise<SecurityCheckResult> {
  const result = await executeCommand(ssh, "find /home -maxdepth 1 -type d -perm -o+w 2>/dev/null | grep -v '^/home$' | wc -l");
  const count = parseInt(result.stdout.trim()) || 0;
  
  if (count === 0) {
    return { name: 'Home Dirs', category: 'File System Security', status: 'pass', message: 'Proper permissions set' };
  }
  return { 
    name: 'Home Dirs', 
    category: 'File System Security', 
    status: 'warn', 
    message: `${count} world-writable home dir(s)`,
    recommendation: 'Fix: chmod 750 /home/*',
  };
}



/** 
 * Safe command execution with fallback.
 * Returns fallback value on any error - this is intentional for benchmark
 * commands where failure is not critical and we want to continue.
 */
async function safeExec(ssh: NodeSSH, cmd: string, fallback: string = 'N/A'): Promise<string> {
  try {
    const result = await executeCommand(ssh, cmd, 30000);
    return result.stdout.trim() || fallback;
  } catch {
    // Command failed - return fallback (this is expected for some commands)
    return fallback;
  }
}

/**
 * Parse I/O speed from dd output
 */
function parseIOSpeed(output: string): number {
  const match = output.match(/([\d.]+)\s*([GM]B\/s)/);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  const unit = match[2];
  return unit === 'GB/s' ? value * 1024 : value; // Convert to MB/s
}

/** Progress callback type */
export type BenchmarkProgressCallback = (step: string) => void;

/**
 * Run comprehensive benchmark on VPS (like bench.sh).
 * 
 * PRIVACY NOTICE: This benchmark contacts external services to determine:
 * - Public IP address (icanhazip.com, ifconfig.me)
 * - Geolocation data (ip-api.com)
 * - Network speed (Linode, Vultr speedtest servers)
 * 
 * Your VPS's public IP will be sent to these services.
 * No other data is transmitted.
 */
export async function runBenchmark(ssh: NodeSSH, onProgress?: BenchmarkProgressCallback): Promise<BenchmarkResult> {
  const startTime = Date.now();
  const progress = (step: string) => onProgress?.(step);
  
  // Privacy notice at start
  progress('Starting benchmark (contacts external servers for IP/speedtest)');
  
  // System info
  progress('System Information');
  const osInfo = await safeExec(ssh, "cat /etc/os-release 2>/dev/null | grep PRETTY_NAME | cut -d'\"' -f2 || cat /etc/redhat-release 2>/dev/null || echo 'Unknown'");
  const kernelInfo = await safeExec(ssh, "uname -r");
  const hostnameInfo = await safeExec(ssh, "hostname");
  const uptimeInfo = await safeExec(ssh, "uptime -p 2>/dev/null || uptime | sed 's/.*up //'");
  const archInfo = await safeExec(ssh, "uname -m");
  const virtInfo = await safeExec(ssh, "systemd-detect-virt 2>/dev/null || echo 'Bare Metal'");
  const tcpCC = await safeExec(ssh, "cat /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null || echo 'N/A'");
  const loadAvg = await safeExec(ssh, "cat /proc/loadavg | awk '{print $1, $2, $3}'");
  
  // CPU info
  progress('CPU Information');
  const cpuModel = await safeExec(ssh, "cat /proc/cpuinfo | grep -m1 'model name' | cut -d: -f2 | xargs");
  const cpuCores = await safeExec(ssh, "nproc", "1");
  const cpuFreq = await safeExec(ssh, "lscpu | grep 'CPU MHz' | awk '{print $3}' | head -1 | xargs printf '%.0f MHz' 2>/dev/null || echo 'N/A'");
  const cpuCache = await safeExec(ssh, "cat /proc/cpuinfo | grep -m1 'cache size' | cut -d: -f2 | xargs");
  
  // Memory info
  progress('Memory Information');
  const memInfo = await safeExec(ssh, "free -h | grep Mem");
  const swapInfo = await safeExec(ssh, "free -h | grep Swap");
  const memParts = memInfo.split(/\s+/);
  const swapParts = swapInfo.split(/\s+/);
  
  // Disk info
  progress('Disk Information');
  const diskInfo = await safeExec(ssh, "df -h / | tail -1");
  const inodeInfo = await safeExec(ssh, "df -i / | tail -1 | awk '{print $5}'");
  const diskParts = diskInfo.split(/\s+/);
  
  // I/O Speedtest (3 runs for average)
  progress('I/O Speedtest (1/3)');
  const io1 = await safeExec(ssh, "dd if=/dev/zero of=/tmp/sb bs=1M count=256 conv=fdatasync 2>&1 | grep -oE '[0-9.]+ [GM]B/s'; rm -f /tmp/sb");
  progress('I/O Speedtest (2/3)');
  const io2 = await safeExec(ssh, "dd if=/dev/zero of=/tmp/sb bs=1M count=256 conv=fdatasync 2>&1 | grep -oE '[0-9.]+ [GM]B/s'; rm -f /tmp/sb");
  progress('I/O Speedtest (3/3)');
  const io3 = await safeExec(ssh, "dd if=/dev/zero of=/tmp/sb bs=1M count=256 conv=fdatasync 2>&1 | grep -oE '[0-9.]+ [GM]B/s'; rm -f /tmp/sb");
  
  // Calculate average I/O
  const io1Val = parseIOSpeed(io1);
  const io2Val = parseIOSpeed(io2);
  const io3Val = parseIOSpeed(io3);
  const ioAvg = (io1Val + io2Val + io3Val) / 3;
  const ioAvgStr = ioAvg > 0 ? `${ioAvg.toFixed(1)} MB/s` : 'N/A';
  
  // Network info
  progress('Network Information');
  let ipv4Info = await safeExec(ssh, "curl -4 -s --max-time 3 icanhazip.com 2>/dev/null || curl -4 -s --max-time 3 ifconfig.me 2>/dev/null || echo 'N/A'");
  if (!/^[\d.]+$/.test(ipv4Info)) ipv4Info = 'N/A';
  
  let ipv6Info = await safeExec(ssh, "curl -6 -s --max-time 3 icanhazip.com 2>/dev/null || echo 'N/A'");
  if (!/^[a-fA-F0-9:]+$/.test(ipv6Info)) ipv6Info = 'N/A';
  
  let provider = 'N/A';
  let region = 'N/A';
  let location = 'N/A';
  if (ipv4Info !== 'N/A') {
    const geoJson = await safeExec(ssh, `curl -s --max-time 3 "http://ip-api.com/json/${ipv4Info}?fields=isp,city,regionName,country" 2>/dev/null`);
    try {
      if (geoJson && geoJson.startsWith('{')) {
        const geo = JSON.parse(geoJson);
        if (geo.isp) provider = geo.isp;
        if (geo.regionName) region = geo.regionName;
        if (geo.city && geo.country) {
          location = geo.city === geo.country ? geo.city : `${geo.city}, ${geo.country}`;
        }
      }
    } catch {
      // Geolocation lookup failed - not critical, continue with defaults
      // This can happen if the external API is unreachable or returns invalid JSON
    }
  }
  
  // Speedtest using curl (like bench.sh)
  const speedtestResults: BenchmarkResult['speedtest'] = [];
  
  // Test servers - from bench.sh (Asia-focused since VPS is in HK)
  const testServers = [
    { name: 'Linode Singapore', host: 'speedtest.singapore.linode.com', url: 'http://speedtest.singapore.linode.com/100MB-singapore.bin' },
    { name: 'Linode Tokyo', host: 'speedtest.tokyo2.linode.com', url: 'http://speedtest.tokyo2.linode.com/100MB-tokyo2.bin' },
    { name: 'Vultr Singapore', host: 'sgp-ping.vultr.com', url: 'http://sgp-ping.vultr.com/vultr.com.100MB.bin' },
    { name: 'Vultr Tokyo', host: 'hnd-jp-ping.vultr.com', url: 'http://hnd-jp-ping.vultr.com/vultr.com.100MB.bin' },
  ];
  
  for (let i = 0; i < testServers.length; i++) {
    const server = testServers[i];
    progress(`Speedtest (${i + 1}/${testServers.length}) - ${server.name}`);
    // Latency test
    const latencyResult = await safeExec(ssh,
      `ping -c 3 -q ${server.host} 2>/dev/null | tail -1 | awk -F'/' '{print $5}' || echo ""`,
      ''
    );
    const latency = latencyResult && !isNaN(parseFloat(latencyResult)) ? `${parseFloat(latencyResult).toFixed(2)} ms` : 'N/A';
    
    // Download speed test using curl - returns bytes per second
    const dlResult = await safeExec(ssh, 
      `curl -m 15 -so /dev/null -w '%{speed_download}' '${server.url}' 2>/dev/null || echo "0"`,
      '0'
    );
    
    // Convert bytes/second to Mbps (bytes * 8 / 1000000)
    let download = 'N/A';
    const dlBytesPerSec = parseFloat(dlResult);
    if (dlBytesPerSec > 0) {
      const mbps = (dlBytesPerSec * 8) / 1000000;
      download = `${mbps.toFixed(2)} Mbps`;
    }
    
    // Upload speed test - generate 10MB of data and upload
    const ulResult = await safeExec(ssh,
      `dd if=/dev/zero bs=1M count=10 2>/dev/null | curl -m 15 -s -w '%{speed_upload}' -X POST -d @- 'http://speedtest.tele2.net/upload.php' -o /dev/null 2>/dev/null || echo "0"`,
      '0'
    );
    
    let upload = 'N/A';
    const ulBytesPerSec = parseFloat(ulResult);
    if (ulBytesPerSec > 0) {
      const mbps = (ulBytesPerSec * 8) / 1000000;
      upload = `${mbps.toFixed(2)} Mbps`;
    }
    
    speedtestResults.push({
      node: server.name,
      download: download,
      upload: upload,
      latency: latency,
    });
  }
  
  // Calculate duration
  const duration = ((Date.now() - startTime) / 1000).toFixed(1);
  const timestamp = new Date().toISOString();
  
  return {
    system: {
      os: osInfo,
      kernel: kernelInfo,
      hostname: hostnameInfo,
      uptime: uptimeInfo.replace('up ', ''),
      arch: archInfo,
      virt: virtInfo,
      tcpCC: tcpCC,
      loadAvg: loadAvg,
    },
    cpu: {
      model: cpuModel,
      cores: parseInt(cpuCores) || 1,
      freq: cpuFreq,
      cache: cpuCache,
    },
    memory: {
      total: memParts[1] || 'N/A',
      used: memParts[2] || 'N/A',
      free: memParts[3] || 'N/A',
      swap: swapParts[1] || 'N/A',
      swapUsed: swapParts[2] || 'N/A',
    },
    disk: {
      total: diskParts[1] || 'N/A',
      used: diskParts[2] || 'N/A',
      free: diskParts[3] || 'N/A',
      usedPercent: diskParts[4] || 'N/A',
      inodesUsed: inodeInfo,
    },
    ioSpeed: {
      test1: io1 || 'N/A',
      test2: io2 || 'N/A',
      test3: io3 || 'N/A',
      average: ioAvgStr,
    },
    network: {
      ipv4: ipv4Info,
      ipv6: ipv6Info,
      provider: provider,
      region: region,
      location: location,
    },
    speedtest: speedtestResults,
    meta: {
      timestamp: timestamp,
      duration: `${duration}s`,
    },
  };
}

/**
 * Format bytes to human readable
 */
export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let index = 0;
  let size = bytes;
  
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }
  
  return `${size.toFixed(2)} ${units[index]}`;
}

/**
 * Format date to relative time
 */
export function formatRelativeTime(date: string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);
  
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  
  return then.toLocaleDateString();
}

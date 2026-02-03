import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import SelectInput from 'ink-select-input';
import TextInput from 'ink-text-input';
import Spinner from 'ink-spinner';
import chalk from 'chalk';
import { configManager, validateHostOrIP } from './config.js';
import { 
  createSSHConnection, 
  openSSHTerminal,
  openSSHWithPassword,
  runSecurityChecks, 
  runBenchmark,
  checkConnectivity,
  formatRelativeTime,
  type ConnectivityResult,
} from './utils.js';
import { TIMING } from './types.js';
import type { Screen, VPSConfig, MenuItem, SecurityCheckResult, BenchmarkResult, AuthMethod } from './types.js';



interface MainMenuProps {
  onNavigate: (screen: Screen, data?: unknown) => void;
}

export function MainMenu({ onNavigate }: MainMenuProps) {
  const vpsList = configManager.getVPSList();
  const [pulse, setPulse] = useState(true);
  
  // Animations
  useEffect(() => {
    const pulseInterval = setInterval(() => setPulse(p => !p), TIMING.PULSE_INTERVAL_MS);
    return () => clearInterval(pulseInterval);
  }, []);
  
  
  
  const items: MenuItem[] = [
    { label: `Add New VPS`, value: 'add-vps' },
    { label: `Manage VPS`, value: 'vps-list' },
    { label: `Quick Connect`, value: 'quick-connect' },
    { label: `Settings`, value: 'settings' },
    { label: `User Guide`, value: 'guide' },
    { label: `Exit`, value: 'exit' },
  ];
  
  const menuInfo: Record<string, string> = {
    'vps-list': 'Manage and monitor your servers directly from the terminal',
    'add-vps': 'Register a new server and configure its connection settings',
    'quick-connect': 'Establish a temporary connection to a server without saving',
    'settings': 'Configure tool preferences and default behavior',
    'guide': 'Access usage instructions, concepts, and best practices',
    'exit': 'Close the tool and return to the terminal',
  };
  
  const { exit } = useApp();
  
  const handleSelect = (item: MenuItem) => {
    if (item.value === 'exit') {
      exit();
    } else {
      onNavigate(item.value as Screen);
    }
  };
  
  // Capitalize first letter of platform name
  const platformName = process.platform.charAt(0).toUpperCase() + process.platform.slice(1);
  
  return (
    <Box flexDirection="column" padding={1}>
      {/* Neon Green Header */}
      <Box flexDirection="column">
        <Text bold color="greenBright">███████╗███████╗██████╗ ██╗   ██╗ ██╗██╗  ██╗</Text>
        <Text bold color="greenBright">██╔════╝██╔════╝██╔══██╗██║   ██║███║╚██╗██╔╝</Text>
        <Text bold color="greenBright">███████╗█████╗  ██████╔╝██║   ██║╚██║ ╚███╔╝ </Text>
        <Text bold color="greenBright">╚════██║██╔══╝  ██╔══██╗╚██╗ ██╔╝ ██║ ██╔██╗ </Text>
        <Text bold color="greenBright">███████║███████╗██║  ██║ ╚████╔╝  ██║██╔╝ ██╗</Text>
        <Text bold color="greenBright">╚══════╝╚══════╝╚═╝  ╚═╝  ╚═══╝   ╚═╝╚═╝  ╚═╝</Text>
        <Box width={45} justifyContent="center">
          <Text backgroundColor="greenBright" color="black" bold> BETA v1.0.0 </Text>
        </Box>
      </Box>
      
      {/* Tagline */}
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>A fully local, interactive TUI for secure VPS management. Connect via SSH,</Text>
        <Text dimColor>run security audits, and benchmark your servers - all from your terminal.</Text>
        <Text dimColor>No cloud dependencies, no tracking. Your data stays on your machine.</Text>
      </Box>
      
      {/* Social Links */}
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text color="green">▸ </Text>
          <Text dimColor>LinkedIn: </Text>
          <Text color="greenBright">{'\u001b]8;;https://www.linkedin.com/in/mhdalif-id/\u0007@mhdalif-id\u001b]8;;\u0007'}</Text>
        </Box>
        <Box>
          <Text color="green">▸ </Text>
          <Text dimColor>GitHub: </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv\u0007@aldevvv\u001b]8;;\u0007'}</Text>
        </Box>
        <Box>
          <Text color="green">▸ </Text>
          <Text dimColor>Instagram: </Text>
          <Text color="greenBright">{'\u001b]8;;https://www.instagram.com/mhdalif.id\u0007@mhdalif.id\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
      
      {/* System Info */}
      <Box marginY={1}>
        <Text color={pulse ? 'green' : 'greenBright'}>●</Text>
        <Text dimColor> Status </Text>
        <Text color="greenBright">Online</Text>
        <Text dimColor>  │  Platform </Text>
        <Text color="greenBright">{platformName}</Text>
        <Text dimColor>  │  Node </Text>
        <Text color="greenBright">{process.version}</Text>
      </Box>
      
      {/* Main Menu */}
      <Box flexDirection="column">
        <Text color="greenBright">═══════════════════════════ <Text bold>Main Menu</Text> ═══════════════════════════</Text>
        <Box marginY={1}>
          <SelectInput 
            items={items.map((item, index) => ({ ...item, index: index + 1 }))} 
            onSelect={handleSelect}
            indicatorComponent={({ isSelected }) => (
              <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
            )}
            itemComponent={({ isSelected, label, value, index }) => (
              <Box>
                {!isSelected && <Text color="green">{(index as number)}. </Text>}
                <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>
                  {label}
                </Text>
                {isSelected && (
                  <Text color="gray"> ({menuInfo[value as string]})</Text>
                )}
              </Box>
            )}
          />
        </Box>
      </Box>
      
      {/* Footer */}
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>Navigate </Text>
          <Text color="greenBright">↑↓</Text>
          <Text dimColor>  │  Select </Text>
          <Text color="greenBright">Enter</Text>
          <Text dimColor>  │  Quit </Text>
          <Text color="greenBright">Ctrl+C</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
    </Box>
  );
}



type AddVPSStep = 'name' | 'host' | 'port' | 'username' | 'authMethod' | 'password' | 'savePassword' | 'keyPath' | 'confirm';

interface AddVPSProps {
  onNavigate: (screen: Screen) => void;
}

export function AddVPS({ onNavigate }: AddVPSProps) {
  const settings = configManager.getSettings();
  const [step, setStep] = useState<AddVPSStep>('name');
  const [name, setName] = useState('');
  const [host, setHost] = useState('');
  const [port, setPort] = useState(String(settings?.defaultPort ?? 22));
  const [username, setUsername] = useState(settings?.defaultUsername ?? 'root');
  const [authMethod, setAuthMethod] = useState<AuthMethod>(settings?.defaultAuthMethod ?? 'password');
  const [password, setPassword] = useState('');
  const [savePassword, setSavePassword] = useState(true); // Default to save
  const [keyPath, setKeyPath] = useState(settings?.defaultKeyPath ?? '~/.ssh/id_rsa');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  
  useInput((input, key) => {
    if (key.escape) {
      onNavigate('main');
    }
  });
  
  const handleNameSubmit = () => {
    const trimmedName = name.trim();
    
    if (!trimmedName) {
      setError('Please enter a name to identify this server (e.g., "Production Server")');
      return;
    }
    
    if (trimmedName.length > 50) {
      setError('Server name is too long. Please use 50 characters or fewer.');
      return;
    }
    
    // Check for control characters or other problematic chars
    if (/[\x00-\x1F\x7F]/.test(trimmedName)) {
      setError('Server name contains invalid control characters. Please use only printable characters.');
      return;
    }
    
    setError('');
    setStep('host');
  };
  
  const handleHostSubmit = () => {
    if (!host.trim()) {
      setError('Please enter the server hostname or IP address (e.g., "192.168.1.100" or "server.example.com")');
      return;
    }
    
    const validation = validateHostOrIP(host);
    if (!validation.valid) {
      setError(validation.error || 'Invalid hostname or IP address');
      return;
    }
    
    setError('');
    setStep('port');
  };
  
  const handlePortSubmit = () => {
    const portNum = parseInt(port);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      setError('Please enter a valid port number between 1 and 65535 (default SSH port is 22)');
      return;
    }
    setError('');
    setStep('username');
  };
  
  const handleUsernameSubmit = () => {
    const trimmedUsername = username.trim();
    
    if (!trimmedUsername) {
      setError('Please enter the SSH username (e.g., "root", "ubuntu", or your server username)');
      return;
    }
    
    // Username validation: alphanumeric, underscore, hyphen, max 32 chars
    if (trimmedUsername.length > 32) {
      setError('Username is too long. Most systems limit usernames to 32 characters.');
      return;
    }
    
    // Valid username pattern (POSIX compliant)
    const usernamePattern = /^[a-z_][a-z0-9_-]*[$]?$/i;
    if (!usernamePattern.test(trimmedUsername)) {
      setError(
        'Invalid username format. Usernames should start with a letter or underscore, ' +
        'and contain only letters, numbers, underscores, and hyphens.'
      );
      return;
    }
    
    setError('');
    setStep('authMethod');
  };
  
  const handleAuthMethodSelect = (item: { value: string }) => {
    setAuthMethod(item.value as AuthMethod);
    setStep(item.value === 'password' ? 'password' : 'keyPath');
  };
  
  const handlePasswordSubmit = () => {
    if (!password) {
      setError('Please enter the SSH password');
      return;
    }
    setError('');
    setStep('savePassword');
  };
  
  const handleSavePasswordSelect = (item: { value: string }) => {
    setSavePassword(item.value === 'yes');
    setStep('confirm');
  };
  
  const handleKeyPathSubmit = () => {
    const trimmedPath = keyPath.trim();
    
    if (!trimmedPath) {
      setError('Please enter the path to your SSH private key file (e.g., "~/.ssh/id_rsa")');
      return;
    }
    
    // Basic path format validation (cross-platform)
    const isUnixPath = trimmedPath.startsWith('/') || trimmedPath.startsWith('~');
    const isWindowsPath = /^[A-Za-z]:[\\/]/.test(trimmedPath); // e.g., C:\Users\...
    
    if (!isUnixPath && !isWindowsPath) {
      setError('Please enter a valid path (e.g., "~/.ssh/id_rsa" or full path to your key file)');
      return;
    }
    
    if (!configManager.validateKeyPath(trimmedPath)) {
      setError(
        'The private key file was not found or is not accessible. Please verify:\n' +
        '  • The file exists at the specified path\n' +
        '  • You have read permissions for the file\n' +
        '  • The path is within an allowed directory (~/.ssh or ~/.config/serv1x)'
      );
      return;
    }
    setError('');
    setStep('confirm');
  };
  
  const handleConfirm = async (item: { value: string }) => {
    if (item.value === 'cancel') {
      onNavigate('main');
      return;
    }
    
    setSaving(true);
    try {
      await configManager.addVPS({
        name,
        host,
        port: parseInt(port),
        username,
        authMethod,
        // Only save password if user chose to save it
        password: (authMethod === 'password' && savePassword) ? password : undefined,
        privateKeyPath: authMethod === 'key' ? keyPath : undefined,
      });
      onNavigate('main');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred while saving the server configuration. Please try again.');
      setSaving(false);
      setStep('name');
    }
  };
  
  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box flexDirection="column">
        <Text bold color="greenBright"> █████╗ ██████╗ ██████╗     ██╗   ██╗██████╗ ███████╗</Text>
        <Text bold color="greenBright">██╔══██╗██╔══██╗██╔══██╗    ██║   ██║██╔══██╗██╔════╝</Text>
        <Text bold color="greenBright">███████║██║  ██║██║  ██║    ██║   ██║██████╔╝███████╗</Text>
        <Text bold color="greenBright">██╔══██║██║  ██║██║  ██║    ╚██╗ ██╔╝██╔═══╝ ╚════██║</Text>
        <Text bold color="greenBright">██║  ██║██████╔╝██████╔╝     ╚████╔╝ ██║     ███████║</Text>
        <Text bold color="greenBright">╚═╝  ╚═╝╚═════╝ ╚═════╝       ╚═══╝  ╚═╝     ╚══════╝</Text>
      </Box>
      
      <Box marginTop={1}>
        <Text dimColor>Register a new server and configure its connection settings.</Text>
      </Box>
      
      {error && (
        <Box marginTop={1}>
          <Text color="red">⚠ {error}</Text>
        </Box>
      )}
      
      {/* Form */}
      <Box marginTop={1} flexDirection="column">
        <Text color="greenBright">═══════════════════ <Text bold>Server Details</Text> ═══════════════════</Text>
        
        {step === 'name' && (
          <Box flexDirection="column" marginTop={1}>
            <Text>Enter VPS Name:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={name} onChange={setName} onSubmit={handleNameSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'host' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Name: </Text><Text color="greenBright">{name}</Text></Box>
            <Text>Enter Host/IP Address:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={host} onChange={setHost} onSubmit={handleHostSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'port' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Name: </Text><Text color="greenBright">{name}</Text></Box>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}</Text></Box>
            <Text>Enter SSH Port (default: {settings?.defaultPort ?? 22}):</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={port} onChange={setPort} onSubmit={handlePortSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'username' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Name: </Text><Text color="greenBright">{name}</Text></Box>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Text>Enter Username:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={username} onChange={setUsername} onSubmit={handleUsernameSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'authMethod' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Name: </Text><Text color="greenBright">{name}</Text></Box>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
            <Text>Select Authentication Method:</Text>
            <Box marginTop={1}>
              <SelectInput
                items={[
                  { label: 'Password', value: 'password' },
                  { label: 'SSH Key', value: 'key' },
                ]}
                onSelect={handleAuthMethodSelect}
                indicatorComponent={({ isSelected }) => (
                  <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : '  '}</Text>
                )}
                itemComponent={({ isSelected, label }) => (
                  <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                )}
              />
            </Box>
          </Box>
        )}
        
        {step === 'password' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Name: </Text><Text color="greenBright">{name}</Text></Box>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
            <Text>Enter Password:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={password} onChange={setPassword} onSubmit={handlePasswordSubmit} mask="*" />
            </Box>
          </Box>
        )}
        
        {step === 'savePassword' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Name: </Text><Text color="greenBright">{name}</Text></Box>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
            <Box><Text dimColor>Pass: </Text><Text color="greenBright">{'*'.repeat(password.length)}</Text></Box>
            <Box marginTop={1} flexDirection="column">
              <Text color="greenBright">Would you like to securely store this password?</Text>
              <Text dimColor>If saved, you won't need to enter it again on future connections.</Text>
            </Box>
            <Box marginTop={1}>
              <SelectInput
                items={[
                  { label: 'Yes, save password (encrypted)', value: 'yes' },
                  { label: 'No, ask every time', value: 'no' },
                ]}
                onSelect={handleSavePasswordSelect}
                indicatorComponent={({ isSelected }) => (
                  <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : '  '}</Text>
                )}
                itemComponent={({ isSelected, label }) => (
                  <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                )}
              />
            </Box>
          </Box>
        )}
        
        {step === 'keyPath' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Name: </Text><Text color="greenBright">{name}</Text></Box>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
            <Text>Enter Private Key Path:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={keyPath} onChange={setKeyPath} onSubmit={handleKeyPathSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'confirm' && (
          <Box flexDirection="column" marginTop={1}>
            <Box flexDirection="column">
              <Box><Text dimColor>Name: </Text><Text color="greenBright">{name}</Text></Box>
              <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
              <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
              <Box>
                <Text dimColor>Auth: </Text>
                <Text color="greenBright">
                  {authMethod === 'key' 
                    ? `SSH Key (${keyPath})` 
                    : savePassword 
                      ? 'Password (saved)' 
                      : 'Password (ask every time)'}
                </Text>
              </Box>
            </Box>
            {saving ? (
              <Box marginTop={1}>
                <Text color="greenBright">[</Text><Spinner type="dots" /><Text color="greenBright">]</Text>
                <Text color="greenBright"> Saving...</Text>
              </Box>
            ) : (
              <Box marginTop={1}>
                <SelectInput
                  items={[
                    { label: 'Save', value: 'save' },
                    { label: 'Cancel', value: 'cancel' },
                  ]}
                  onSelect={handleConfirm}
                  indicatorComponent={({ isSelected }) => (
                    <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : '  '}</Text>
                  )}
                  itemComponent={({ isSelected, label }) => (
                    <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                  )}
                />
              </Box>
            )}
          </Box>
        )}
      </Box>
      
      {/* Footer */}
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>Navigate </Text>
          <Text color="greenBright">↑↓</Text>
          <Text dimColor>  │  Select </Text>
          <Text color="greenBright">Enter</Text>
          <Text dimColor>  │  Cancel </Text>
          <Text color="greenBright">ESC</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
    </Box>
  );
}

type QuickConnectStep = 'host' | 'port' | 'username' | 'authMethod' | 'password' | 'keyPath' | 'confirm';

interface QuickConnectProps {
  onNavigate: (screen: Screen) => void;
}

export function QuickConnect({ onNavigate }: QuickConnectProps) {
  const settings = configManager.getSettings();
  const [step, setStep] = useState<QuickConnectStep>('host');
  const [host, setHost] = useState('');
  const [port, setPort] = useState(String(settings?.defaultPort ?? 22));
  const [username, setUsername] = useState(settings?.defaultUsername ?? 'root');
  const [authMethod, setAuthMethod] = useState<AuthMethod>(settings?.defaultAuthMethod ?? 'password');
  const [password, setPassword] = useState('');
  const [keyPath, setKeyPath] = useState(settings?.defaultKeyPath ?? '~/.ssh/id_rsa');
  const [error, setError] = useState('');
  const [connecting, setConnecting] = useState(false);
  const { exit } = useApp();
  
  useInput((input, key) => {
    if (key.escape) {
      onNavigate('main');
    }
  });
  
  const handleHostSubmit = () => {
    if (!host.trim()) {
      setError('Please enter the server hostname or IP address to connect to');
      return;
    }
    
    const validation = validateHostOrIP(host);
    if (!validation.valid) {
      setError(validation.error || 'Invalid hostname or IP address');
      return;
    }
    
    setError('');
    setStep('port');
  };
  
  const handlePortSubmit = () => {
    const portNum = parseInt(port);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      setError('Please enter a valid port number between 1 and 65535 (default SSH port is 22)');
      return;
    }
    setError('');
    setStep('username');
  };
  
  const handleUsernameSubmit = () => {
    const trimmedUsername = username.trim();
    
    if (!trimmedUsername) {
      setError('Please enter the SSH username for authentication');
      return;
    }
    
    // Username validation: alphanumeric, underscore, hyphen, max 32 chars
    if (trimmedUsername.length > 32) {
      setError('Username is too long. Most systems limit usernames to 32 characters.');
      return;
    }
    
    // Valid username pattern (POSIX compliant)
    const usernamePattern = /^[a-z_][a-z0-9_-]*[$]?$/i;
    if (!usernamePattern.test(trimmedUsername)) {
      setError(
        'Invalid username format. Usernames should start with a letter or underscore, ' +
        'and contain only letters, numbers, underscores, and hyphens.'
      );
      return;
    }
    
    setError('');
    setStep('authMethod');
  };
  
  const handleAuthMethodSelect = (item: { value: string }) => {
    setAuthMethod(item.value as AuthMethod);
    setStep(item.value === 'password' ? 'password' : 'keyPath');
  };
  
  const handlePasswordSubmit = () => {
    setError('');
    setStep('confirm');
  };
  
  const handleKeyPathSubmit = () => {
    const trimmedPath = keyPath.trim();
    
    if (!trimmedPath) {
      setError('Please enter the path to your SSH private key file (e.g., "~/.ssh/id_rsa")');
      return;
    }
    
    // Basic path format validation (cross-platform)
    const isUnixPath = trimmedPath.startsWith('/') || trimmedPath.startsWith('~');
    const isWindowsPath = /^[A-Za-z]:[\\/]/.test(trimmedPath);
    
    if (!isUnixPath && !isWindowsPath) {
      setError('Please enter a valid path (e.g., "~/.ssh/id_rsa" or full path to your key file)');
      return;
    }
    
    if (!configManager.validateKeyPath(trimmedPath)) {
      setError(
        'The private key file was not found or is not accessible. Please verify the file exists ' +
        'and is within an allowed directory (~/.ssh or ~/.config/serv1x).'
      );
      return;
    }
    setError('');
    setStep('confirm');
  };
  
  const handleConfirm = async (item: { value: string }) => {
    if (item.value === 'cancel') {
      onNavigate('main');
      return;
    }
    
    setConnecting(true);
    
    // Exit Ink and open SSH terminal with node-pty
    exit();
    
    openSSHWithPassword(
      host.trim(),
      parseInt(port),
      username.trim(),
      password,
      authMethod === 'key' ? keyPath : undefined
    );
  };
  
  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box flexDirection="column">
        <Text bold color="greenBright"> ██████╗ ██████╗ ███╗   ██╗███╗   ██╗███████╗ ██████╗████████╗</Text>
        <Text bold color="greenBright">██╔════╝██╔═══██╗████╗  ██║████╗  ██║██╔════╝██╔════╝╚══██╔══╝</Text>
        <Text bold color="greenBright">██║     ██║   ██║██╔██╗ ██║██╔██╗ ██║█████╗  ██║        ██║   </Text>
        <Text bold color="greenBright">██║     ██║   ██║██║╚██╗██║██║╚██╗██║██╔══╝  ██║        ██║   </Text>
        <Text bold color="greenBright">╚██████╗╚██████╔╝██║ ╚████║██║ ╚████║███████╗╚██████╗   ██║   </Text>
        <Text bold color="greenBright"> ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝  ╚═══╝╚══════╝ ╚═════╝   ╚═╝   </Text>
      </Box>
      
      {/* Tagline */}
      <Box marginTop={1}>
        <Text dimColor>Establish a temporary SSH connection without saving credentials.</Text>
      </Box>
      
      {error && (
        <Box marginTop={1}>
          <Text color="red">⚠ {error}</Text>
        </Box>
      )}
      
      {/* Form */}
      <Box marginTop={1} flexDirection="column">
        <Text color="greenBright">═══════════════════ <Text bold>Connection Details</Text> ═══════════════════</Text>
        
        {step === 'host' && (
          <Box flexDirection="column" marginTop={1}>
            <Text>Enter Host/IP Address:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={host} onChange={setHost} onSubmit={handleHostSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'port' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}</Text></Box>
            <Text>Enter SSH Port (default: 22):</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={port} onChange={setPort} onSubmit={handlePortSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'username' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Text>Enter Username:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={username} onChange={setUsername} onSubmit={handleUsernameSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'authMethod' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
            <Text>Select Authentication Method:</Text>
            <Box marginTop={1}>
              <SelectInput
                items={[
                  { label: 'Password', value: 'password' },
                  { label: 'SSH Key', value: 'key' },
                ]}
                onSelect={handleAuthMethodSelect}
                indicatorComponent={({ isSelected }) => (
                  <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : '  '}</Text>
                )}
                itemComponent={({ isSelected, label }) => (
                  <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                )}
              />
            </Box>
          </Box>
        )}
        
        {step === 'password' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
            <Text>Enter Password:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={password} onChange={setPassword} onSubmit={handlePasswordSubmit} mask="*" />
            </Box>
          </Box>
        )}
        
        {step === 'keyPath' && (
          <Box flexDirection="column" marginTop={1}>
            <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
            <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
            <Text>Enter Private Key Path:</Text>
            <Box>
              <Text color="greenBright">▸ </Text>
              <TextInput value={keyPath} onChange={setKeyPath} onSubmit={handleKeyPathSubmit} />
            </Box>
          </Box>
        )}
        
        {step === 'confirm' && (
          <Box flexDirection="column" marginTop={1}>
            <Box flexDirection="column">
              <Box><Text dimColor>Host: </Text><Text color="greenBright">{host}:{port}</Text></Box>
              <Box><Text dimColor>User: </Text><Text color="greenBright">{username}</Text></Box>
              <Box><Text dimColor>Auth: </Text><Text color="greenBright">{authMethod === 'key' ? `SSH Key (${keyPath})` : 'Password'}</Text></Box>
            </Box>
            {connecting ? (
              <Box marginTop={1}>
                <Text color="greenBright">[</Text><Spinner type="dots" /><Text color="greenBright">]</Text>
                <Text color="greenBright"> Connecting...</Text>
              </Box>
            ) : (
              <Box marginTop={1}>
                <SelectInput
                  items={[
                    { label: 'Connect', value: 'connect' },
                    { label: 'Cancel', value: 'cancel' },
                  ]}
                  onSelect={handleConfirm}
                  indicatorComponent={({ isSelected }) => (
                    <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : '  '}</Text>
                  )}
                  itemComponent={({ isSelected, label }) => (
                    <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                  )}
                />
              </Box>
            )}
          </Box>
        )}
      </Box>
      
      {/* Footer */}
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>Press </Text>
          <Text color="greenBright">ESC</Text>
          <Text dimColor> to cancel</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Note: Connection details are not saved and will be lost after disconnecting.</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
    </Box>
  );
}



interface VPSListProps {
  onNavigate: (screen: Screen, data?: unknown) => void;
}

export function VPSList({ onNavigate }: VPSListProps) {
  const vpsList = configManager.getVPSList();
  const [pulse, setPulse] = useState(true);
  
  useEffect(() => {
    const interval = setInterval(() => setPulse(p => !p), TIMING.PULSE_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);
  
  useInput((input, key) => {
    if (key.escape) {
      onNavigate('main');
    }
  });
  
  if (vpsList.length === 0) {
    return (
      <Box flexDirection="column" padding={1}>
        <Box flexDirection="column">
          <Text bold color="greenBright">███╗   ███╗ █████╗ ███╗   ██╗ █████╗  ██████╗ ███████╗</Text>
          <Text bold color="greenBright">████╗ ████║██╔══██╗████╗  ██║██╔══██╗██╔════╝ ██╔════╝</Text>
          <Text bold color="greenBright">██╔████╔██║███████║██╔██╗ ██║███████║██║  ███╗█████╗  </Text>
          <Text bold color="greenBright">██║╚██╔╝██║██╔══██║██║╚██╗██║██╔══██║██║   ██║██╔══╝  </Text>
          <Text bold color="greenBright">██║ ╚═╝ ██║██║  ██║██║ ╚████║██║  ██║╚██████╔╝███████╗</Text>
          <Text bold color="greenBright">╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝</Text>
        </Box>
        <Box marginY={1}>
          <Text color="yellow">⚠ No VPS configured yet.</Text>
        </Box>
        <Text dimColor>Add your first server from the main menu to get started.</Text>
        <Box marginTop={1}>
          <Text dimColor>Press </Text>
          <Text color="greenBright">ESC</Text>
          <Text dimColor> to go back</Text>
        </Box>
      </Box>
    );
  }
  
  const items = vpsList.map((vps, index) => ({
    label: vps.name,
    value: vps.id,
    authMethod: vps.authMethod,
    passwordSaved: vps.authMethod === 'password' && !!vps.encryptedPassword,
    index: index + 1,
  }));
  
  const handleSelect = (item: { value: string }) => {
    onNavigate('vps-detail', item.value);
  };
  
  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box flexDirection="column">
        <Text bold color="greenBright">███╗   ███╗ █████╗ ███╗   ██╗ █████╗  ██████╗ ███████╗</Text>
        <Text bold color="greenBright">████╗ ████║██╔══██╗████╗  ██║██╔══██╗██╔════╝ ██╔════╝</Text>
        <Text bold color="greenBright">██╔████╔██║███████║██╔██╗ ██║███████║██║  ███╗█████╗  </Text>
        <Text bold color="greenBright">██║╚██╔╝██║██╔══██║██║╚██╗██║██╔══██║██║   ██║██╔══╝  </Text>
        <Text bold color="greenBright">██║ ╚═╝ ██║██║  ██║██║ ╚████║██║  ██║╚██████╔╝███████╗</Text>
        <Text bold color="greenBright">╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝</Text>
      </Box>
      
      <Box marginY={1}>
        <Text color={pulse ? 'green' : 'greenBright'}>●</Text>
        <Text color="greenBright"> {vpsList.length}</Text>
        <Text dimColor> Server{vpsList.length !== 1 ? 's' : ''} Registered / Saved</Text>
      </Box>
      
      <Text color="greenBright">═══════════════════ <Text bold>Server List</Text> ═══════════════════</Text>
      
      <Box marginY={1}>
        <SelectInput 
          items={items} 
          onSelect={handleSelect}
          indicatorComponent={({ isSelected }) => (
            <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
          )}
          itemComponent={({ isSelected, label, authMethod, passwordSaved, index }) => (
            <Box>
              {!isSelected && <Text color="green">{(index as number)}. </Text>}
              <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>
                {label}
              </Text>
              <Text dimColor>
                {' '}({authMethod === 'key' 
                  ? 'SSH Key' 
                  : passwordSaved 
                    ? 'Password - Saved' 
                    : 'Password - Not Saved'})
              </Text>
            </Box>
          )}
        />
      </Box>
      
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>Navigate </Text>
          <Text color="greenBright">↑↓</Text>
          <Text dimColor>  │  Select </Text>
          <Text color="greenBright">Enter</Text>
          <Text dimColor>  │  Back </Text>
          <Text color="greenBright">ESC</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
    </Box>
  );
}



interface VPSDetailProps {
  vpsId: string;
  onNavigate: (screen: Screen, data?: unknown) => void;
}

interface VPSUser {
  name: string;
  isRoot: boolean;
}

interface VPSInfo {
  users: VPSUser[];
  ports: string[];
  ufwStatus: string;
}

export function VPSDetail({ vpsId, onNavigate }: VPSDetailProps) {
  const vps = configManager.getVPS(vpsId);
  const { exit } = useApp();
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [offlineReason, setOfflineReason] = useState<string>('');
  const [vpsInfo, setVpsInfo] = useState<VPSInfo>({ users: [], ports: [], ufwStatus: 'N/A' });
  const [loadingInfo, setLoadingInfo] = useState(false);
  const hasChecked = useRef(false);
  
  useEffect(() => {
    if (!vps || hasChecked.current) return;
    hasChecked.current = true;
    
    // Check connectivity
    checkConnectivity(vps.host, vps.port).then((result) => {
      setStatus(result.online ? 'online' : 'offline');
      if (!result.online && result.error) {
        setOfflineReason(result.error);
      }
      
      // Fetch VPS info if online
      if (result.online) {
        setLoadingInfo(true);
        fetchVPSInfo(vps).then(setVpsInfo).finally(() => setLoadingInfo(false));
      }
    });
  }, [vps]);
  
  // Common port names
  const portNames: Record<string, string> = {
    '22': 'SSH', '80': 'HTTP', '443': 'HTTPS', '21': 'FTP', '25': 'SMTP',
    '53': 'DNS', '3306': 'MySQL', '5432': 'PostgreSQL', '6379': 'Redis',
    '27017': 'MongoDB', '8080': 'HTTP-Alt', '3000': 'Dev', '5000': 'Dev',
  };
  
  const fetchVPSInfo = async (vpsConfig: VPSConfig): Promise<VPSInfo> => {
    try {
      const ssh = await createSSHConnection(vpsConfig);
      
      // Get users with login shell (exclude system users with nologin/false)
      const usersResult = await ssh.execCommand(
        "awk -F: '$7 !~ /(nologin|false)$/ && $3 >= 1000 {print $1}' /etc/passwd | head -10"
      );
      
      // Check which users have sudo access
      const sudoersResult = await ssh.execCommand(
        "getent group sudo wheel 2>/dev/null | cut -d: -f4 | tr ',' '\\n' | sort -u"
      );
      const sudoers = sudoersResult.stdout ? sudoersResult.stdout.trim().split('\n') : [];
      
      // Get listening ports
      const portsResult = await ssh.execCommand(
        "ss -tuln 2>/dev/null | grep LISTEN | awk '{print $5}' | grep -oE '[0-9]+$' | sort -nu | head -15 | tr '\\n' ',' | sed 's/,$//'"
      );
      
      // Get UFW status
      const ufwResult = await ssh.execCommand(
        "ufw status 2>/dev/null | head -1"
      );
      
      ssh.dispose();
      
      const users: VPSUser[] = usersResult.stdout ? 
        usersResult.stdout.trim().split('\n').filter(Boolean).map(name => ({
          name,
          isRoot: sudoers.includes(name)
        })).sort((a, b) => (b.isRoot ? 1 : 0) - (a.isRoot ? 1 : 0)) : [];
      
      const ports = portsResult.stdout ? portsResult.stdout.trim().split(',').filter(Boolean) : [];
      
      let ufwStatus = 'N/A';
      if (ufwResult.stdout) {
        if (ufwResult.stdout.toLowerCase().includes('status: active')) ufwStatus = 'Active';
        else if (ufwResult.stdout.toLowerCase().includes('status: inactive')) ufwStatus = 'Inactive';
      } else if (ufwResult.stderr?.includes('command not found') || ufwResult.code !== 0) {
        ufwStatus = 'N/A';
      }
      
      return { users, ports, ufwStatus };
    } catch {
      // Failed to fetch live status - connection may have dropped
      // Return empty defaults to allow UI to continue
      return { users: [], ports: [], ufwStatus: 'N/A' };
    }
  };
  
  useInput((input, key) => {
    if (key.escape) {
      onNavigate('vps-list');
    }
  });
  
  if (!vps) {
    return (
      <Box padding={1}>
        <Text color="red">VPS not found</Text>
      </Box>
    );
  }
  
  const items = [
    { label: 'SSH Connect', value: 'ssh', index: 1 },
    { label: 'Security Check', value: 'security', index: 2 },
    { label: 'Benchmark', value: 'benchmark', index: 3 },
    { label: 'Edit VPS', value: 'edit', index: 4 },
    { label: 'Delete VPS', value: 'delete', index: 5 },
  ];
  
  const handleSelect = (item: { value: string }) => {
    switch (item.value) {
      case 'back':
        onNavigate('vps-list');
        break;
      case 'ssh':
        configManager.updateLastConnected(vpsId);
        exit();
        openSSHTerminal(vps);
        break;
      case 'security':
        onNavigate('security-check', vpsId);
        break;
      case 'benchmark':
        onNavigate('benchmark', vpsId);
        break;
      case 'edit':
        onNavigate('edit-vps', vpsId);
        break;
      case 'delete':
        configManager.deleteVPS(vpsId);
        onNavigate('vps-list');
        break;
      default:
        // All cases handled explicitly
        break;
    }
  };
  
  const actionInfo: Record<string, string> = {
    'ssh': 'Open terminal session',
    'security': 'Run security audit',
    'benchmark': 'Test performance',
    'edit': 'Modify settings',
    'delete': 'Remove this server',
  };

  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box>
        <Text bold color="greenBright">◆ </Text>
        <Text bold color="greenBright">{vps.name}</Text>
        <Text>  </Text>
        {status === 'checking' ? (
          <><Text color="yellow">[</Text><Spinner type="dots" /><Text color="yellow">]</Text><Text color="yellow"> Checking</Text></>
        ) : status === 'online' ? (
          <Text backgroundColor="green" color="white" bold> ONLINE </Text>
        ) : (
          <Text backgroundColor="red" color="white" bold> OFFLINE </Text>
        )}
      </Box>
      
      {offlineReason && status === 'offline' && (
        <Box marginTop={1}>
          <Text color="red">⚠ {offlineReason}</Text>
        </Box>
      )}
      
      {/* Server Info */}
      <Box marginY={1} flexDirection="column">
        <Text color="greenBright">═══════════════════ <Text bold>Server Info</Text> ═══════════════════</Text>
        <Box marginTop={1} flexDirection="column">
          <Box>
            <Box width={16}><Text dimColor>Hostname</Text></Box>
            <Text color="greenBright">{vps.host}</Text>
          </Box>
          <Box>
            <Box width={16}><Text dimColor>Port Number</Text></Box>
            <Text color="greenBright">{vps.port}</Text>
          </Box>
          <Box>
            <Box width={16}><Text dimColor>Username</Text></Box>
            <Text color="greenBright">{vps.username}</Text>
          </Box>
          <Box>
            <Box width={16}><Text dimColor>Auth Method</Text></Box>
            <Text color="greenBright">{vps.authMethod === 'key' ? 'SSH Key' : 'Password'}</Text>
          </Box>
          {vps.lastConnected && (
            <Box>
              <Box width={16}><Text dimColor>Last Connected</Text></Box>
              <Text color="greenBright">{formatRelativeTime(vps.lastConnected)}</Text>
            </Box>
          )}
        </Box>
      </Box>
      
      {/* Live Info */}
      {status === 'online' && (
        <Box flexDirection="column">
          <Text color="greenBright">═══════════════════ <Text bold>Live Status</Text> ═══════════════════</Text>
          {loadingInfo ? (
            <Box marginTop={1}>
              <Text color="greenBright">[</Text><Spinner type="dots" /><Text color="greenBright">]</Text>
              <Text color="greenBright"> Fetching Server Info...</Text>
            </Box>
          ) : (
            <Box marginTop={1} flexDirection="column">
              <Box>
                <Box width={16}><Text dimColor>Users</Text></Box>
                {vpsInfo.users.length > 0 ? (
                  <Text color="white">
                    {vpsInfo.users.map((u, i) => (
                      <Text key={u.name}>
                        {i > 0 && ', '}
                        <Text color="greenBright">{u.name}</Text>
                        <Text dimColor> ({u.isRoot ? 'Sudoer' : 'User'})</Text>
                      </Text>
                    ))}
                  </Text>
                ) : <Text dimColor>N/A</Text>}
              </Box>
              <Box>
                <Box width={16}><Text dimColor>Open Ports</Text></Box>
                {vpsInfo.ports.length > 0 ? (
                  <Text>
                    {vpsInfo.ports.map((p, i) => (
                      <Text key={p}>
                        {i > 0 && ', '}
                        <Text color="greenBright">{p}</Text>
                        {portNames[p] && <Text dimColor> ({portNames[p]})</Text>}
                      </Text>
                    ))}
                  </Text>
                ) : <Text dimColor>N/A</Text>}
              </Box>
              <Box>
                <Box width={16}><Text dimColor>Firewall (UFW)</Text></Box>
                {vpsInfo.ufwStatus === 'Active' ? (
                  <Text color="greenBright">● Active</Text>
                ) : vpsInfo.ufwStatus === 'Inactive' ? (
                  <Text color="red">● Inactive</Text>
                ) : (
                  <Text dimColor>N/A</Text>
                )}
              </Box>
            </Box>
          )}
        </Box>
      )}
      
      {/* Actions */}
      <Box marginTop={1} flexDirection="column">
        <Text color="greenBright">═════════════════════ <Text bold>Actions</Text> ═════════════════════</Text>
        <Box marginY={1}>
          <SelectInput 
            items={items} 
            onSelect={handleSelect}
            indicatorComponent={({ isSelected }) => (
              <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
            )}
            itemComponent={({ isSelected, label, value, index }) => (
              <Box>
                {!isSelected && <Text color="green">{index as number}. </Text>}
                <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>
                  {label}
                </Text>
                {isSelected && (
                  <Text color="gray"> ({actionInfo[value as string]})</Text>
                )}
              </Box>
            )}
          />
        </Box>
      </Box>
      
      {/* Footer */}
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>Navigate </Text>
          <Text color="greenBright">↑↓</Text>
          <Text dimColor>  │  Select </Text>
          <Text color="greenBright">Enter</Text>
          <Text dimColor>  │  Back </Text>
          <Text color="greenBright">ESC</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
    </Box>
  );
}

type EditVPSStep = 'select' | 'name' | 'host' | 'port' | 'username' | 'authMethod' | 'password' | 'keyPath';

interface EditVPSProps {
  vpsId: string;
  onNavigate: (screen: Screen, data?: unknown) => void;
}

export function EditVPS({ vpsId, onNavigate }: EditVPSProps) {
  const vps = configManager.getVPS(vpsId);
  const [step, setStep] = useState<EditVPSStep>('select');
  const [name, setName] = useState(vps?.name || '');
  const [host, setHost] = useState(vps?.host || '');
  const [port, setPort] = useState(String(vps?.port || 22));
  const [username, setUsername] = useState(vps?.username || '');
  const [authMethod, setAuthMethod] = useState<AuthMethod>(vps?.authMethod || 'password');
  const [password, setPassword] = useState('');
  const [keyPath, setKeyPath] = useState(vps?.privateKeyPath || '~/.ssh/id_rsa');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  
  useInput((input, key) => {
    if (key.escape) {
      if (step === 'select') {
        onNavigate('vps-detail', vpsId);
      } else {
        setStep('select');
        setError('');
      }
    }
  });
  
  if (!vps) {
    return <Box padding={1}><Text color="red">VPS not found</Text></Box>;
  }
  
  const saveField = async (field: string, value: unknown) => {
    setSaving(true);
    try {
      if (field === 'password') {
        await configManager.updateVPS(vpsId, { password: value as string });
      } else {
        await configManager.updateVPS(vpsId, { [field]: value });
      }
      setStep('select');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };
  
  const handleNameSubmit = () => {
    if (!name.trim()) { setError('Name is required'); return; }
    saveField('name', name.trim());
  };
  
  const handleHostSubmit = () => {
    if (!host.trim()) { setError('Host is required'); return; }
    saveField('host', host.trim());
  };
  
  const handlePortSubmit = () => {
    const portNum = parseInt(port);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      setError('Port must be between 1-65535'); return;
    }
    saveField('port', portNum);
  };
  
  const handleUsernameSubmit = () => {
    if (!username.trim()) { setError('Username is required'); return; }
    saveField('username', username.trim());
  };
  
  const handleAuthMethodSelect = async (item: { value: string }) => {
    const newMethod = item.value as AuthMethod;
    setAuthMethod(newMethod);
    await saveField('authMethod', newMethod);
    if (newMethod === 'password') {
      setStep('password');
    } else {
      setStep('keyPath');
    }
  };
  
  const handlePasswordSubmit = () => {
    if (!password) { setError('Password is required'); return; }
    saveField('password', password);
  };
  
  const handleKeyPathSubmit = () => {
    if (!configManager.validateKeyPath(keyPath)) {
      setError('Private key file not found'); return;
    }
    saveField('privateKeyPath', keyPath);
  };
  
  const editItems = [
    { label: 'Name', value: 'name', current: vps.name },
    { label: 'Hostname', value: 'host', current: vps.host },
    { label: 'Port Number', value: 'port', current: String(vps.port) },
    { label: 'Username', value: 'username', current: vps.username },
    { label: 'Auth Method', value: 'authMethod', current: vps.authMethod === 'key' ? 'SSH Key' : 'Password' },
    { label: vps.authMethod === 'key' ? 'Key Path' : 'Password', value: vps.authMethod === 'key' ? 'keyPath' : 'password', current: vps.authMethod === 'key' ? (vps.privateKeyPath || 'Not set') : '••••••••' },
  ];
  
  const handleSelectField = (item: { value: string }) => {
    setStep(item.value as EditVPSStep);
  };
  
  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box>
        <Text bold color="greenBright">◆ </Text>
        <Text bold color="greenBright">Edit VPS</Text>
        <Text dimColor>  ›  </Text>
        <Text color="greenBright">{vps.name}</Text>
      </Box>
      
      {error && (
        <Box marginY={1}>
          <Text color="red">⚠ {error}</Text>
        </Box>
      )}
      
      {saving && (
        <Box marginY={1}>
          <Text color="greenBright">[</Text><Spinner type="dots" /><Text color="greenBright">]</Text>
          <Text color="greenBright"> Saving...</Text>
        </Box>
      )}
      
      {step === 'select' && !saving && (
        <Box marginY={1} flexDirection="column">
          <Text color="greenBright">═══════════════════ <Text bold>Edit Fields</Text> ═══════════════════</Text>
          <Box marginY={1}>
            <SelectInput 
              items={editItems} 
              onSelect={handleSelectField}
              indicatorComponent={({ isSelected }) => (
                <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : '  '}</Text>
              )}
              itemComponent={({ isSelected, label, current }) => (
                <Box>
                  <Box width={14}>
                    <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                  </Box>
                  <Text dimColor>: </Text>
                  <Text color={isSelected ? 'greenBright' : 'gray'}>{current as string}</Text>
                </Box>
              )}
            />
          </Box>
        </Box>
      )}
      
      {step === 'name' && !saving && (
        <Box flexDirection="column" marginY={1}>
          <Text color="greenBright">═══════════════════ <Text bold>Edit Name</Text> ════════════════════</Text>
          <Box marginTop={1}>
            <Text color="greenBright">▸ </Text>
            <TextInput value={name} onChange={setName} onSubmit={handleNameSubmit} />
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Press </Text>
            <Text color="greenBright">Enter</Text>
            <Text dimColor> to save</Text>
          </Box>
        </Box>
      )}
      
      {step === 'host' && !saving && (
        <Box flexDirection="column" marginY={1}>
          <Text color="greenBright">═══════════════════ <Text bold>Edit Hostname</Text> ═════════════════</Text>
          <Box marginTop={1}>
            <Text color="greenBright">▸ </Text>
            <TextInput value={host} onChange={setHost} onSubmit={handleHostSubmit} />
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Press </Text>
            <Text color="greenBright">Enter</Text>
            <Text dimColor> to save</Text>
          </Box>
        </Box>
      )}
      
      {step === 'port' && !saving && (
        <Box flexDirection="column" marginY={1}>
          <Text color="greenBright">═══════════════════ <Text bold>Edit Port</Text> ════════════════════</Text>
          <Box marginTop={1}>
            <Text color="greenBright">▸ </Text>
            <TextInput value={port} onChange={setPort} onSubmit={handlePortSubmit} />
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Press </Text>
            <Text color="greenBright">Enter</Text>
            <Text dimColor> to save</Text>
          </Box>
        </Box>
      )}
      
      {step === 'username' && !saving && (
        <Box flexDirection="column" marginY={1}>
          <Text color="greenBright">═══════════════════ <Text bold>Edit Username</Text> ═════════════════</Text>
          <Box marginTop={1}>
            <Text color="greenBright">▸ </Text>
            <TextInput value={username} onChange={setUsername} onSubmit={handleUsernameSubmit} />
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Press </Text>
            <Text color="greenBright">Enter</Text>
            <Text dimColor> to save</Text>
          </Box>
        </Box>
      )}
      
      {step === 'authMethod' && !saving && (
        <Box flexDirection="column" marginY={1}>
          <Text color="greenBright">═══════════════════ <Text bold>Auth Method</Text> ══════════════════</Text>
          <Box marginY={1}>
            <SelectInput
              items={[
                { label: 'Password', value: 'password' },
                { label: 'SSH Key', value: 'key' },
              ]}
              onSelect={handleAuthMethodSelect}
              indicatorComponent={({ isSelected }) => (
                <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : '  '}</Text>
              )}
              itemComponent={({ isSelected, label }) => (
                <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
              )}
            />
          </Box>
        </Box>
      )}
      
      {step === 'password' && !saving && (
        <Box flexDirection="column" marginY={1}>
          <Text color="greenBright">═══════════════════ <Text bold>New Password</Text> ═════════════════</Text>
          <Box marginTop={1}>
            <Text color="greenBright">▸ </Text>
            <TextInput value={password} onChange={setPassword} onSubmit={handlePasswordSubmit} mask="*" />
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Press </Text>
            <Text color="greenBright">Enter</Text>
            <Text dimColor> to save</Text>
          </Box>
        </Box>
      )}
      
      {step === 'keyPath' && !saving && (
        <Box flexDirection="column" marginY={1}>
          <Text color="greenBright">═══════════════════ <Text bold>Key Path</Text> ════════════════════</Text>
          <Box marginTop={1}>
            <Text color="greenBright">▸ </Text>
            <TextInput value={keyPath} onChange={setKeyPath} onSubmit={handleKeyPathSubmit} />
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Press </Text>
            <Text color="greenBright">Enter</Text>
            <Text dimColor> to save</Text>
          </Box>
        </Box>
      )}
      
      {/* Footer */}
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>{step === 'select' ? 'Select ' : 'Save '}</Text>
          <Text color="greenBright">{step === 'select' ? '↑↓' : 'Enter'}</Text>
          <Text dimColor>  │  {step === 'select' ? 'Edit ' : 'Cancel '}</Text>
          <Text color="greenBright">{step === 'select' ? 'Enter' : 'ESC'}</Text>
          <Text dimColor>  │  Back </Text>
          <Text color="greenBright">ESC</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
    </Box>
  );
}

interface SecurityCheckProps {
  vpsId: string;
  onNavigate: (screen: Screen, data?: unknown) => void;
}

export function SecurityCheck({ vpsId, onNavigate }: SecurityCheckProps) {
  const vps = configManager.getVPS(vpsId);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState('Connecting...');
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [results, setResults] = useState<SecurityCheckResult[]>([]);
  const hasStarted = useRef(false);
  
  useEffect(() => {
    if (!vps) return;
    if (hasStarted.current) return;
    hasStarted.current = true;
    
    (async () => {
      let ssh: Awaited<ReturnType<typeof createSSHConnection>> | null = null;
      
      try {
        setCurrentStep('Connecting to VPS...');
        ssh = await createSSHConnection(vps);
        setCompletedSteps(['Connected to VPS']);
        
        let prevStep = '';
        const checkResults = await runSecurityChecks(ssh, (step) => {
          if (step !== 'Complete' && step !== prevStep) {
            setCurrentStep(step);
            if (prevStep) {
              setCompletedSteps(prev => prev.includes(prevStep) ? prev : [...prev, prevStep]);
            }
            prevStep = step;
          }
        }, vps.port);
        
        if (prevStep) {
          setCompletedSteps(prev => prev.includes(prevStep) ? prev : [...prev, prevStep]);
        }
        
        setResults(checkResults);
        setLoading(false);
        ssh.dispose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Connection failed');
        setLoading(false);
        ssh?.dispose();
      }
    })();
  }, [vps]);
  
  useInput((input, key) => {
    if (key.escape || key.return) {
      onNavigate('vps-detail', vpsId);
    }
  });
  
  if (!vps) {
    return <Box padding={1}><Text color="red">VPS not found</Text></Box>;
  }
  
  // Helper for status display - Neon theme
  const StatusBadge = ({ status }: { status: SecurityCheckResult['status'] }) => {
    const config: Record<string, { color: string; label: string }> = {
      pass: { color: 'green', label: 'PASSED' },
      warn: { color: 'yellow', label: 'WARNING' },
      fail: { color: 'red', label: 'RISKY' },
      info: { color: 'cyan', label: 'INFO' },
    };
    const { color, label } = config[status] || config.info;
    return <Text color={color}>[{label}]</Text>;
  };
  
  // Group results by category
  const groupedResults = results.reduce((acc, result) => {
    const cat = result.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(result);
    return acc;
  }, {} as Record<string, SecurityCheckResult[]>);
  
  // Count by status
  const counts = { pass: 0, warn: 0, fail: 0, info: 0 };
  for (const r of results) {
    counts[r.status]++;
  }
  
  const categories = Object.entries(groupedResults);
  const totalChecks = results.length;
  const scorePercent = totalChecks > 0 ? Math.round((counts.pass / totalChecks) * 100) : 0;
  const [startTime] = useState(Date.now());
  const [finishTime, setFinishTime] = useState<number | null>(null);
  
  // Set finish time when results are loaded
  useEffect(() => {
    if (results.length > 0 && !finishTime) {
      setFinishTime(Date.now());
    }
  }, [results, finishTime]);
  
  return (
    <Box flexDirection="column" padding={1}>
      {/* Futuristic Neon Header */}
      <Box flexDirection="column">
        <Text bold color="greenBright">███████╗███████╗ ██████╗██╗   ██╗██████╗ ██╗████████╗██╗   ██╗</Text>
        <Text bold color="greenBright">██╔════╝██╔════╝██╔════╝██║   ██║██╔══██╗██║╚══██╔══╝╚██╗ ██╔╝</Text>
        <Text bold color="greenBright">███████╗█████╗  ██║     ██║   ██║██████╔╝██║   ██║    ╚████╔╝ </Text>
        <Text bold color="greenBright">╚════██║██╔══╝  ██║     ██║   ██║██╔══██╗██║   ██║     ╚██╔╝  </Text>
        <Text bold color="greenBright">███████║███████╗╚██████╗╚██████╔╝██║  ██║██║   ██║      ██║   </Text>
        <Text bold color="greenBright">╚══════╝╚══════╝ ╚═════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝   ╚═╝      ╚═╝   </Text>
      </Box>
      <Box marginY={1}>
        <Text color="green">Target: </Text><Text color="greenBright">{vps.name}</Text>
        <Text color="green">  │  Host: </Text><Text color="greenBright">{vps.host}:{vps.port}</Text>
      </Box>
      
      {loading ? (
        <Box marginY={1} flexDirection="column">
          <Box>
            <Text color="greenBright">[</Text>
            <Spinner type="dots" />
            <Text color="greenBright">]</Text>
            <Text color="greenBright"> Running Security Check...</Text>
          </Box>
          <Box marginTop={1} flexDirection="column">
            {completedSteps.map((step, i) => (
              <Box key={i}>
                <Text color="green">  [✓] </Text>
                <Text color="greenBright">{step}</Text>
              </Box>
            ))}
            {currentStep && !completedSteps.includes(currentStep) && (
              <Box>
                <Text color="yellow">  [●] </Text>
                <Text color="yellow">{currentStep}</Text>
              </Box>
            )}
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
            <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x v1.0\u001b]8;;\u0007'}</Text>
          </Box>
        </Box>
      ) : error ? (
        <Box marginY={1}>
          <Text color="red">[✗] Error: {error}</Text>
        </Box>
      ) : (
        <Box flexDirection="column">
          {/* Results */}
          {categories.map(([category, items]) => (
            <Box key={category} flexDirection="column">
              <Text bold color="greenBright">▸ {category}</Text>
              <Box flexDirection="column" marginLeft={2}>
                {items.map((result, i) => (
                  <Box key={i} flexDirection="column">
                    <Box>
                      <Box width={14}><Text color="gray">{result.name}</Text></Box>
                      <Box width={10}><StatusBadge status={result.status} /></Box>
                      <Text color={result.status === 'pass' ? 'greenBright' : result.status === 'fail' ? 'red' : result.status === 'warn' ? 'yellow' : 'white'}>
                        {result.message || 'OK'}
                      </Text>
                    </Box>
                    {result.recommendation && (
                      <Box marginLeft={14}>
                        <Text color="cyan">└─ {result.recommendation}</Text>
                      </Box>
                    )}
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
          
          {/* Security Summary */}
          <Box marginTop={1} flexDirection="column">
            <Box marginY={1}>
              <Text color="greenBright">═══════════════════════ </Text>
              <Text bold color="greenBright">Security Summary</Text>
              <Text color="greenBright"> ═══════════════════════</Text>
            </Box>
            <Box marginBottom={1}>
              <Text color="greenBright">Score </Text><Text bold color="black" backgroundColor="greenBright"> {scorePercent}% </Text>
              <Text>   </Text>
              <Text backgroundColor="green" color="black"> {counts.pass} </Text><Text color="green"> Passed  </Text>
              <Text backgroundColor="yellow" color="black"> {counts.warn} </Text><Text color="yellow"> Warnings  </Text>
              <Text backgroundColor="red" color="white"> {counts.fail} </Text><Text color="red"> Risky  </Text>
              <Text backgroundColor="cyan" color="black"> {counts.info} </Text><Text color="cyan"> Info</Text>
            </Box>
            <Box flexDirection="column">
              <Text color="gray">
                {(() => {
                  const narratives: string[] = [];
                  
                  // SSH Authentication narrative
                  const rootLogin = results.find(r => r.name === 'Root Login');
                  const password = results.find(r => r.name === 'Password');
                  const sshPort = results.find(r => r.name === 'SSH Port');
                  
                  if (rootLogin?.status === 'pass' && password?.status === 'pass') {
                    narratives.push('This VPS is managed using key-based SSH authentication with root login and password access disabled, ensuring that all connections are explicitly authorized and resistant to brute-force attacks.');
                  } else if (rootLogin?.status === 'pass') {
                    narratives.push('Root login is properly disabled, however password authentication remains enabled which may expose the server to brute-force attempts.');
                  } else if (password?.status === 'pass') {
                    narratives.push('Password authentication is disabled in favor of key-based access, though root login configuration should be reviewed for optimal security.');
                  } else {
                    narratives.push('SSH authentication configuration requires attention - both root login and password authentication settings should be hardened to prevent unauthorized access.');
                  }
                  
                  // Port narrative
                  if (sshPort?.status === 'pass') {
                    narratives.push('SSH is running on a non-standard port, reducing exposure to automated scanning and bot attacks.');
                  }
                  
                  // Firewall narrative
                  const firewall = results.find(r => r.name === 'Firewall');
                  const openPorts = results.find(r => r.name === 'Open Ports');
                  
                  if (firewall?.status === 'pass') {
                    narratives.push('Network traffic is filtered through an active firewall, providing a strong perimeter defense against unauthorized connections.');
                  } else if (firewall?.status === 'fail') {
                    narratives.push('No active firewall was detected, leaving the server exposed to potential network-based attacks. Implementing UFW or iptables is strongly recommended.');
                  }
                  
                  if (openPorts?.status === 'pass') {
                    narratives.push('Port exposure is minimal with no high-risk services publicly accessible.');
                  } else if (openPorts?.status === 'warn') {
                    narratives.push('Some potentially risky ports are exposed and should be reviewed to ensure they are necessary and properly secured.');
                  }
                  
                  // System security narrative
                  const fail2ban = results.find(r => r.name === 'Fail2Ban');
                  const updates = results.find(r => r.name === 'Updates');
                  
                  if (fail2ban?.status === 'pass') {
                    narratives.push('Fail2Ban is actively monitoring and blocking suspicious login attempts.');
                  }
                  
                  if (updates?.status === 'pass') {
                    narratives.push('The system is up-to-date with all security patches applied.');
                  } else if (updates?.status === 'warn') {
                    narratives.push('Pending security updates should be installed to address known vulnerabilities.');
                  }
                  
                  // Overall assessment
                  if (scorePercent >= 80) {
                    narratives.push('Overall, this server maintains a strong security posture focused on minimal attack surface and explicit trust boundaries.');
                  } else if (scorePercent >= 60) {
                    narratives.push('The current configuration provides moderate protection but addressing the identified issues would significantly improve the security posture.');
                  } else {
                    narratives.push('Immediate attention is required to address critical security gaps and establish a more defensible configuration.');
                  }
                  
                  return narratives.join(' ');
                })()}
              </Text>
            </Box>
            <Box marginTop={1}>
              <Text dimColor>Finished in </Text>
              <Text color="greenBright">{finishTime ? ((finishTime - startTime) / 1000).toFixed(1) : '0'}s</Text>
              <Text dimColor>  │  Timestamp </Text>
              <Text color="greenBright">{new Date().toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }).replace(/\b(am|pm)\b/gi, m => m.toUpperCase())}</Text>
            </Box>
          </Box>
          
          {/* Footer - only show with results */}
          <Box marginTop={2} flexDirection="column">
            <Box>
              <Text dimColor>Press </Text>
              <Text color="greenBright">ENTER</Text>
              <Text dimColor> to continue or </Text>
              <Text color="greenBright">ESC</Text>
              <Text dimColor> to go back</Text>
            </Box>
            <Box marginTop={1}>
              <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
              <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x v1.0\u001b]8;;\u0007'}</Text>
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
}



interface BenchmarkProps {
  vpsId: string;
  onNavigate: (screen: Screen, data?: unknown) => void;
}

/** Helper component for benchmark rows */
function BenchRow({ label, value, color = 'white' }: { label: string; value: string; color?: string }) {
  return (
    <Box>
      <Box width={18}><Text dimColor>{label}</Text></Box>
      <Text color={color}>{value}</Text>
    </Box>
  );
}

/** Helper to get color based on disk speed */
function getSpeedColor(speed: string): string {
  if (speed === 'N/A') return 'gray';
  const num = parseFloat(speed);
  if (speed.includes('GB')) return 'green';
  if (num >= 500) return 'green';
  if (num >= 200) return 'yellow';
  return 'red';
}

export function Benchmark({ vpsId, onNavigate }: BenchmarkProps) {
  const vps = configManager.getVPS(vpsId);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState('Connecting to VPS...');
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [result, setResult] = useState<BenchmarkResult | null>(null);
  const hasStarted = useRef(false);
  
  useEffect(() => {
    if (!vps) return;
    if (hasStarted.current) return;
    hasStarted.current = true;
    
    (async () => {
      let ssh: Awaited<ReturnType<typeof createSSHConnection>> | null = null;
      
      try {
        setCurrentStep('Connecting to VPS...');
        ssh = await createSSHConnection(vps);
        setCompletedSteps(prev => [...prev, 'Connected to VPS']);
        
        let prevStep = '';
        const benchResult = await runBenchmark(ssh, (step) => {
          // Mark previous step as done when moving to new step
          if (prevStep && prevStep !== step) {
            const prevMain = prevStep.split(' (')[0];
            const currMain = step.split(' (')[0];
            // Only mark complete if different main category
            if (prevMain !== currMain) {
              setCompletedSteps(prev => 
                prev.includes(prevMain) ? prev : [...prev, prevMain]
              );
            }
          }
          setCurrentStep(step);
          prevStep = step;
        });
        // Mark final step as done
        if (prevStep) {
          const finalMain = prevStep.split(' (')[0];
          setCompletedSteps(prev => 
            prev.includes(finalMain) ? prev : [...prev, finalMain]
          );
        }
        
        setResult(benchResult);
        setLoading(false);
        ssh.dispose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Connection failed');
        setLoading(false);
        ssh?.dispose();
      }
    })();
  }, [vps]);
  
  useInput((input, key) => {
    if (key.escape || key.return) {
      onNavigate('vps-detail', vpsId);
    }
  });
  
  if (!vps) {
    return <Box padding={1}><Text color="red">VPS not found</Text></Box>;
  }
  
  return (
    <Box flexDirection="column" padding={1}>
      {/* Neon Green Header */}
      <Box flexDirection="column">
        <Text bold color="greenBright">██████╗ ███████╗███╗   ██╗ ██████╗██╗  ██╗███╗   ███╗ █████╗ ██████╗ ██╗  ██╗</Text>
        <Text bold color="greenBright">██╔══██╗██╔════╝████╗  ██║██╔════╝██║  ██║████╗ ████║██╔══██╗██╔══██╗██║ ██╔╝</Text>
        <Text bold color="greenBright">██████╔╝█████╗  ██╔██╗ ██║██║     ███████║██╔████╔██║███████║██████╔╝█████╔╝ </Text>
        <Text bold color="greenBright">██╔══██╗██╔══╝  ██║╚██╗██║██║     ██╔══██║██║╚██╔╝██║██╔══██║██╔══██╗██╔═██╗ </Text>
        <Text bold color="greenBright">██████╔╝███████╗██║ ╚████║╚██████╗██║  ██║██║ ╚═╝ ██║██║  ██║██║  ██║██║  ██╗</Text>
        <Text bold color="greenBright">╚═════╝ ╚══════╝╚═╝  ╚═══╝ ╚═════╝╚═╝  ╚═╝╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝</Text>
      </Box>
      <Box marginY={1}>
        <Text color="green">Target: </Text><Text color="greenBright">{vps.name}</Text>
        <Text color="green">  │  Host: </Text><Text color="greenBright">{vps.host}:{vps.port}</Text>
      </Box>
      
      {loading ? (
        <Box marginY={1} flexDirection="column">
          <Box>
            <Text color="greenBright">[</Text>
            <Spinner type="dots" />
            <Text color="greenBright">]</Text>
            <Text color="greenBright"> Running Benchmark...</Text>
          </Box>
          <Box marginTop={1} flexDirection="column">
            {completedSteps.map((step, i) => (
              <Box key={i}>
                <Text color="green">  [✓] </Text>
                <Text color="greenBright">{step}</Text>
              </Box>
            ))}
            {currentStep && !completedSteps.includes(currentStep.split(' (')[0]) && (
              <Box>
                <Text color="yellow">  [●] </Text>
                <Text color="yellow">{currentStep}</Text>
              </Box>
            )}
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
            <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x v1.0\u001b]8;;\u0007'}</Text>
          </Box>
        </Box>
      ) : error ? (
        <Box marginY={1}>
          <Text color="red">[✗] Error: {error}</Text>
        </Box>
      ) : result ? (
        <Box flexDirection="column">
          {/* System Info */}
          <Text bold color="greenBright">▸ System Information</Text>
          <Box flexDirection="column" marginLeft={2}>
            <BenchRow label="OS:" value={result.system.os} color="cyan" />
            <BenchRow label="Kernel:" value={result.system.kernel} color="cyan" />
            <BenchRow label="Hostname:" value={result.system.hostname} color="white" />
            <BenchRow label="Uptime:" value={result.system.uptime} color="green" />
            <BenchRow label="Arch:" value={result.system.arch} color="white" />
            <BenchRow label="Virtualization:" value={result.system.virt} color="magenta" />
            <BenchRow label="TCP CC:" value={result.system.tcpCC} color="cyan" />
            <BenchRow label="Load Average:" value={result.system.loadAvg} color="yellow" />
          </Box>
          
          {/* CPU Info */}
          <Text bold color="greenBright">▸ CPU Information</Text>
          <Box flexDirection="column" marginLeft={2}>
            <BenchRow label="Model:" value={result.cpu.model} color="cyan" />
            <BenchRow label="Cores:" value={String(result.cpu.cores)} color="green" />
            <BenchRow label="Frequency:" value={result.cpu.freq} color="white" />
            <BenchRow label="Cache:" value={result.cpu.cache} color="white" />
          </Box>
          {/* Memory Info */}
          <Text bold color="greenBright">▸ Memory Information</Text>
          <Box flexDirection="column" marginLeft={2}>
            <BenchRow label="Total:" value={result.memory.total} color="cyan" />
            <BenchRow label="Used:" value={result.memory.used} color="yellow" />
            <BenchRow label="Free:" value={result.memory.free} color="green" />
            <BenchRow label="Swap:" value={result.memory.swap} color="white" />
            <BenchRow label="Swap Used:" value={result.memory.swapUsed} color="white" />
          </Box>
          {/* Disk Info */}
          <Text bold color="greenBright">▸ Disk Information</Text>
          <Box flexDirection="column" marginLeft={2}>
            <BenchRow label="Total:" value={result.disk.total} color="cyan" />
            <BenchRow label="Used:" value={`${result.disk.used} (${result.disk.usedPercent})`} color="yellow" />
            <BenchRow label="Free:" value={result.disk.free} color="green" />
            <BenchRow label="Inodes Used:" value={result.disk.inodesUsed} color="white" />
          </Box>
          {/* I/O Speedtest */}
          <Text bold color="greenBright">▸ I/O Speedtest</Text>
          <Box flexDirection="column" marginLeft={2}>
            <BenchRow label="I/O Speed (1st):" value={result.ioSpeed.test1} color={getSpeedColor(result.ioSpeed.test1)} />
            <BenchRow label="I/O Speed (2nd):" value={result.ioSpeed.test2} color={getSpeedColor(result.ioSpeed.test2)} />
            <BenchRow label="I/O Speed (3rd):" value={result.ioSpeed.test3} color={getSpeedColor(result.ioSpeed.test3)} />
            <BenchRow label="Average:" value={result.ioSpeed.average} color="green" />
          </Box>
          {/* Network Info */}
          <Text bold color="greenBright">▸ Network Information</Text>
          <Box flexDirection="column" marginLeft={2}>
            <BenchRow label="IPv4:" value={result.network.ipv4} color="cyan" />
            <BenchRow label="IPv6:" value={result.network.ipv6} color="cyan" />
            <BenchRow label="Provider:" value={result.network.provider} color="magenta" />
            <BenchRow label="Region:" value={result.network.region} color="white" />
            <BenchRow label="Location:" value={result.network.location} color="white" />
          </Box>
          {/* Speedtest */}
          {result.speedtest.length > 0 && (
            <>
              <Text bold color="greenBright">▸ Speedtest Results</Text>
              <Box flexDirection="column" marginLeft={2}>
                <Box>
                  <Box width={20}><Text dimColor>Node</Text></Box>
                  <Box width={15}><Text dimColor>Download</Text></Box>
                  <Box width={15}><Text dimColor>Upload</Text></Box>
                  <Box width={12}><Text dimColor>Latency</Text></Box>
                </Box>
                {result.speedtest.map((st, i) => (
                  <Box key={i}>
                    <Box width={20}><Text color="cyan">{st.node}</Text></Box>
                    <Box width={15}><Text color="green">{st.download}</Text></Box>
                    <Box width={15}><Text color="yellow">{st.upload}</Text></Box>
                    <Box width={12}><Text color="magenta">{st.latency}</Text></Box>
                  </Box>
                ))}
              </Box>
            </>
          )}
          
          {/* Benchmark Duration */}
          <Box marginTop={1} flexDirection="column">
            <Text color="greenBright">═══════════════════════ Benchmark Duration ═══════════════════════</Text>
            <Box marginTop={1}>
              <Text dimColor>Finished in </Text>
              <Text color="greenBright">{result.meta.duration}</Text>
              <Text dimColor>  │  Timestamp </Text>
              <Text color="greenBright">{new Date(result.meta.timestamp).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }).replace(/\b(am|pm)\b/gi, m => m.toUpperCase())}</Text>
            </Box>
          </Box>
          
          {/* Footer */}
          <Box marginTop={2} flexDirection="column">
            <Box>
              <Text dimColor>Press </Text>
              <Text color="greenBright">ENTER</Text>
              <Text dimColor> to continue or </Text>
              <Text color="greenBright">ESC</Text>
              <Text dimColor> to go back</Text>
            </Box>
            <Box marginTop={1}>
              <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
              <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x v1.0\u001b]8;;\u0007'}</Text>
            </Box>
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}

interface GuideProps {
  onNavigate: (screen: Screen) => void;
}

type GuideSection = 'overview' | 'add-vps' | 'manage-vps' | 'quick-connect' | 'security' | 'benchmark' | 'settings' | 'back';

export function Guide({ onNavigate }: GuideProps) {
  const [section, setSection] = useState<GuideSection>('overview');
  
  useInput((input, key) => {
    if (key.escape) {
      onNavigate('main');
    }
  });
  
  const menuItems = [
    { label: 'Overview', value: 'overview' },
    { label: 'Add New VPS', value: 'add-vps' },
    { label: 'Manage VPS', value: 'manage-vps' },
    { label: 'Quick Connect', value: 'quick-connect' },
    { label: 'Security Check', value: 'security' },
    { label: 'Benchmark', value: 'benchmark' },
    { label: 'Settings', value: 'settings' },
    { label: 'Back to Main Menu', value: 'back' },
  ];
  
  const menuInfo: Record<string, string> = {
    'overview': 'Learn what serv1x is and how to get started quickly',
    'add-vps': 'Step-by-step guide to register and configure a new server',
    'manage-vps': 'How to connect, monitor, and manage your saved servers',
    'quick-connect': 'One-time connections without saving server details',
    'security': 'Understanding the 13 security audits and their results',
    'benchmark': 'Server performance testing and what metrics mean',
    'settings': 'Configure defaults, security options, and data management',
    'back': 'Return to the main menu',
  };
  
  const handleSelect = (item: { value: string }) => {
    if (item.value === 'back') {
      onNavigate('main');
    } else {
      setSection(item.value as GuideSection);
    }
  };
  
  const renderContent = () => {
    switch (section) {
      case 'add-vps':
        return (
          <Box flexDirection="column" marginTop={1}>
            <Text color="greenBright">═══════════════════════ <Text bold>Add New VPS</Text> ═══════════════════════</Text>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">What is this?</Text>
              <Text dimColor>Register a new VPS server to manage through serv1x. Your credentials</Text>
              <Text dimColor>are encrypted and stored locally on your machine.</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Step-by-Step Process</Text>
              <Text color="green">  1.</Text><Text> Server Name</Text>
              <Text dimColor>     A friendly name to identify this server (e.g., "Production Web")</Text>
              <Text color="green">  2.</Text><Text> Host Address</Text>
              <Text dimColor>     IP address (192.168.1.100) or hostname (server.example.com)</Text>
              <Text color="green">  3.</Text><Text> SSH Port</Text>
              <Text dimColor>     Usually 22, but some servers use custom ports for security</Text>
              <Text color="green">  4.</Text><Text> Username</Text>
              <Text dimColor>     SSH user (root, ubuntu, admin, or your custom user)</Text>
              <Text color="green">  5.</Text><Text> Authentication Method</Text>
              <Text dimColor>     Choose between Password or SSH Key authentication</Text>
              <Text color="green">  6.</Text><Text> Credentials</Text>
              <Text dimColor>     Enter password (will be encrypted) or path to SSH private key</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Security Notes</Text>
              <Text dimColor>  • Passwords are encrypted using <Text color="green">AES-256-GCM</Text> with <Text color="green">Argon2id</Text> key derivation</Text>
              <Text dimColor>  • SSH keys are recommended over passwords for better security</Text>
              <Text dimColor>  • You can choose not to save passwords - you'll be prompted each time</Text>
              <Text dimColor>  • Config files are protected with 600 permissions (owner-only access)</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Tips</Text>
              <Text dimColor>  • Use descriptive names like "Prod-Web-US" or "Dev-DB-Singapore"</Text>
              <Text dimColor>  • You can edit all details later through Manage VPS → Edit</Text>
              <Text dimColor>  • Test connection with Quick Connect before adding if unsure</Text>
            </Box>
          </Box>
        );
      
      case 'manage-vps':
        return (
          <Box flexDirection="column" marginTop={1}>
            <Text color="greenBright">═══════════════════════ <Text bold>Manage VPS</Text> ════════════════════════</Text>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">What is this?</Text>
              <Text dimColor>Central hub for all your saved servers. View details, connect via SSH,</Text>
              <Text dimColor>run security audits, benchmark performance, or modify configurations.</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Server List View</Text>
              <Text dimColor>  Shows all your registered servers with quick status indicators.</Text>
              <Text dimColor>  Select a server to see detailed information and available actions.</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Server Detail View</Text>
              <Text dimColor>  When you select a server, you'll see:</Text>
              <Text dimColor>  • Connection info (host, port, username, auth method)</Text>
              <Text dimColor>  • Last connection timestamp</Text>
              <Text dimColor>  • System users with login shells</Text>
              <Text dimColor>  • Users with sudo privileges</Text>
              <Text dimColor>  • Open/listening ports</Text>
              <Text dimColor>  • Firewall status (UFW/iptables)</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Available Actions</Text>
              <Text color="green">  ▸ SSH Connect</Text><Text dimColor>     - Opens interactive terminal session</Text>
              <Text color="green">  ▸ Security Check</Text><Text dimColor>  - Runs 13 comprehensive security audits</Text>
              <Text color="green">  ▸ Benchmark</Text><Text dimColor>       - Tests CPU, memory, disk, network performance</Text>
              <Text color="green">  ▸ Edit</Text><Text dimColor>            - Modify server name, host, credentials, etc.</Text>
              <Text color="green">  ▸ Delete</Text><Text dimColor>          - Permanently remove server from your list</Text>
            </Box>
          </Box>
        );
      
      case 'quick-connect':
        return (
          <Box flexDirection="column" marginTop={1}>
            <Text color="greenBright">══════════════════════ <Text bold>Quick Connect</Text> ══════════════════════</Text>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">What is this?</Text>
              <Text dimColor>Establish a one-time SSH connection without saving any credentials.</Text>
              <Text dimColor>Perfect for testing or infrequent server access.</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">When to Use</Text>
              <Text dimColor>  • Testing a new server before deciding to add it permanently</Text>
              <Text dimColor>  • Connecting to a server you'll only access once or rarely</Text>
              <Text dimColor>  • When you prefer not to store any credentials locally</Text>
              <Text dimColor>  • Troubleshooting servers not in your saved list</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">How It Works</Text>
              <Text dimColor>  1. Enter the server's hostname or IP address</Text>
              <Text dimColor>  2. Specify the SSH port (default: 22)</Text>
              <Text dimColor>  3. Enter your username</Text>
              <Text dimColor>  4. Choose authentication method (password/key)</Text>
              <Text dimColor>  5. Provide credentials</Text>
              <Text dimColor>  6. Connect immediately - nothing is saved</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Important Notes</Text>
              <Text dimColor>  • <Text color="yellow">Nothing is saved</Text> - you'll need to re-enter everything next time</Text>
              <Text dimColor>  • For frequent connections, consider using Add New VPS instead</Text>
              <Text dimColor>  • Password is held in memory only during the session</Text>
              <Text dimColor>  • Host key verification still applies for security</Text>
            </Box>
          </Box>
        );
      
      case 'security':
        return (
          <Box flexDirection="column" marginTop={1}>
            <Text color="greenBright">═════════════════════ <Text bold>Security Check</Text> ═════════════════════</Text>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">What is this?</Text>
              <Text dimColor>Comprehensive security audit that checks 13 critical aspects of your</Text>
              <Text dimColor>server's configuration. Helps identify vulnerabilities and misconfigurations.</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Checks Performed</Text>
              <Text color="green">  1. Root Login</Text><Text dimColor>        - Is direct root SSH access disabled?</Text>
              <Text color="green">  2. Password Auth</Text><Text dimColor>     - Is password authentication disabled?</Text>
              <Text color="green">  3. SSH Port</Text><Text dimColor>          - Using non-standard port (not 22)?</Text>
              <Text color="green">  4. SSH Version</Text><Text dimColor>       - Is OpenSSH version up to date?</Text>
              <Text color="green">  5. Firewall</Text><Text dimColor>          - Is UFW/iptables/firewalld active?</Text>
              <Text color="green">  6. Fail2ban</Text><Text dimColor>          - Is brute-force protection running?</Text>
              <Text color="green">  7. Open Ports</Text><Text dimColor>        - Any unnecessary exposed services?</Text>
              <Text color="green">  8. Sudo NOPASSWD</Text><Text dimColor>     - Any insecure passwordless sudo rules?</Text>
              <Text color="green">  9. Auto Updates</Text><Text dimColor>      - Are security updates automatic?</Text>
              <Text color="green">  10. SELinux/AppArmor</Text><Text dimColor> - Is mandatory access control enabled?</Text>
              <Text color="green">  11. Home Permissions</Text><Text dimColor> - Are home directories properly secured?</Text>
              <Text color="green">  12. Failed Logins</Text><Text dimColor>    - Recent failed authentication attempts?</Text>
              <Text color="green">  13. System Updates</Text><Text dimColor>   - Are there pending security patches?</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Result Status Indicators</Text>
              <Text>  <Text color="green">● Pass</Text>    - Configuration meets security best practices</Text>
              <Text>  <Text color="yellow">● Warning</Text> - Not critical, but recommended to address</Text>
              <Text>  <Text color="red">● Fail</Text>    - Security risk that should be fixed</Text>
              <Text>  <Text color="blue">● Info</Text>    - Informational, no action required</Text>
            </Box>
          </Box>
        );
      
      case 'benchmark':
        return (
          <Box flexDirection="column" marginTop={1}>
            <Text color="greenBright">════════════════════════ <Text bold>Benchmark</Text> ════════════════════════</Text>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">What is this?</Text>
              <Text dimColor>Comprehensive server performance testing similar to popular tools like</Text>
              <Text dimColor>bench.sh. Tests CPU, memory, disk I/O, and network speed.</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Tests Performed</Text>
              <Text color="green">  ▸ System Information</Text>
              <Text dimColor>    OS distribution, kernel version, hostname, uptime,</Text>
              <Text dimColor>    architecture, virtualization type, TCP congestion control</Text>
              
              <Text color="green">  ▸ CPU Details</Text>
              <Text dimColor>    Processor model, core count, frequency, cache size</Text>
              
              <Text color="green">  ▸ Memory Usage</Text>
              <Text dimColor>    Total RAM, used/free memory, swap space utilization</Text>
              
              <Text color="green">  ▸ Disk Information</Text>
              <Text dimColor>    Total space, used/free space, usage percentage, inode usage</Text>
              
              <Text color="green">  ▸ I/O Speed Test</Text>
              <Text dimColor>    3 sequential disk write tests using dd, calculates average</Text>
              
              <Text color="green">  ▸ Network Information</Text>
              <Text dimColor>    Public IPv4/IPv6, ISP/provider, geographic location</Text>
              
              <Text color="green">  ▸ Speed Test</Text>
              <Text dimColor>    Download speed from multiple global nodes (Linode, Vultr)</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Duration & Notes</Text>
              <Text dimColor>  • Full benchmark takes approximately 1-2 minutes</Text>
              <Text dimColor>  • I/O tests write temporary data (cleaned up automatically)</Text>
              <Text dimColor>  • Speed test connects to Singapore, Tokyo, and other nodes</Text>
              <Text dimColor>  • Results show timestamp for future reference</Text>
            </Box>
          </Box>
        );
      
      case 'settings':
        return (
          <Box flexDirection="column" marginTop={1}>
            <Text color="greenBright">═════════════════════════ <Text bold>Settings</Text> ═════════════════════════</Text>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Connection Settings</Text>
              <Text color="green">  ▸ Default Port</Text>
              <Text dimColor>    SSH port pre-filled when adding new servers (default: 22)</Text>
              <Text color="green">  ▸ Connection Timeout</Text>
              <Text dimColor>    Maximum time to wait for SSH connection (default: 60 seconds)</Text>
              <Text color="green">  ▸ Keep Alive Interval</Text>
              <Text dimColor>    Interval for sending keepalive packets to prevent disconnection</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Security Settings</Text>
              <Text color="green">  ▸ Strict Host Key Checking</Text>
              <Text dimColor>    When enabled (recommended), verifies server identity on each</Text>
              <Text dimColor>    connection. Protects against man-in-the-middle attacks.</Text>
              <Text dimColor>    If a server's key changes, you'll be warned before connecting.</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Default Values</Text>
              <Text color="green">  ▸ Default Username</Text>
              <Text dimColor>    Pre-filled username when adding servers (default: root)</Text>
              <Text color="green">  ▸ Default Auth Method</Text>
              <Text dimColor>    Preferred authentication: Password or SSH Key</Text>
              <Text color="green">  ▸ Default Key Path</Text>
              <Text dimColor>    Path to SSH private key (default: ~/.ssh/id_rsa)</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Data Management</Text>
              <Text color="green">  ▸ Export Configuration</Text>
              <Text dimColor>    Backup your server list to JSON (passwords NOT included)</Text>
              <Text color="green">  ▸ Reset Settings</Text>
              <Text dimColor>    Restore all settings to their default values</Text>
              <Text color="green">  ▸ Clear All Data</Text>
              <Text dimColor>    <Text color="red">Danger:</Text> Permanently delete all servers and settings</Text>
            </Box>
          </Box>
        );
      
      default:
        return (
          <Box flexDirection="column" marginTop={1}>
            <Text color="greenBright">═════════════════════════ <Text bold>Overview</Text> ═════════════════════════</Text>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">What is serv1x?</Text>
              <Text dimColor>A terminal-based tool for managing multiple VPS servers. Everything runs</Text>
              <Text dimColor>locally on your machine - no cloud services, no accounts, no tracking.</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Quick Start Guide</Text>
              <Text color="green">  1.</Text><Text> Add your first server using "Add New VPS"</Text>
              <Text color="green">  2.</Text><Text> Go to "Manage VPS" to see your servers</Text>
              <Text color="green">  3.</Text><Text> Select a server to connect, audit, or benchmark</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Key Features</Text>
              <Text dimColor>  • <Text color="greenBright">SSH Terminal</Text>     - Interactive shell sessions</Text>
              <Text dimColor>  • <Text color="greenBright">Security Audit</Text>   - 13 comprehensive security checks</Text>
              <Text dimColor>  • <Text color="greenBright">Benchmarking</Text>     - CPU, memory, disk, network tests</Text>
              <Text dimColor>  • <Text color="greenBright">Encrypted Storage</Text> - AES-256-GCM + Argon2id</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Security Highlights</Text>
              <Text dimColor>  • Passwords encrypted with military-grade AES-256-GCM</Text>
              <Text dimColor>  • Key derivation uses Argon2id (GPU/ASIC resistant)</Text>
              <Text dimColor>  • Config files secured with 600 permissions</Text>
              <Text dimColor>  • Host key verification prevents MITM attacks</Text>
              <Text dimColor>  • Export function strips all passwords for safe sharing</Text>
            </Box>
            
            <Box marginTop={1} flexDirection="column">
              <Text bold color="greenBright">Config Location</Text>
              <Text dimColor>  {configManager.getConfigPath()}</Text>
            </Box>
          </Box>
        );
    }
  };
  
  return (
    <Box flexDirection="column" padding={1}>
      <Box flexDirection="column">
        <Text bold color="greenBright">███████╗███████╗██████╗ ██╗   ██╗ ██╗██╗  ██╗</Text>
        <Text bold color="greenBright">██╔════╝██╔════╝██╔══██╗██║   ██║███║╚██╗██╔╝</Text>
        <Text bold color="greenBright">███████╗█████╗  ██████╔╝██║   ██║╚██║ ╚███╔╝ </Text>
        <Text bold color="greenBright">╚════██║██╔══╝  ██╔══██╗╚██╗ ██╔╝ ██║ ██╔██╗ </Text>
        <Text bold color="greenBright">███████║███████╗██║  ██║ ╚████╔╝  ██║██╔╝ ██╗</Text>
        <Text bold color="greenBright">╚══════╝╚══════╝╚═╝  ╚═╝  ╚═══╝   ╚═╝╚═╝  ╚═╝</Text>
      </Box>
      
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>Complete documentation for serv1x features and functionality.</Text>
        <Text dimColor>Select a topic below to learn more about each feature.</Text>
      </Box>
      
      <Box flexDirection="column" marginTop={1}>
        <Text color="greenBright">════════════════════════ <Text bold>User Guide</Text> ════════════════════════</Text>
        <Box marginY={1}>
          <SelectInput 
            items={menuItems.map((item, index) => ({ ...item, index: index + 1 }))} 
            onSelect={handleSelect}
            indicatorComponent={({ isSelected }) => (
              <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
            )}
            itemComponent={({ isSelected, label, value, index }) => (
              <Box>
                {!isSelected && <Text color="green">{(index as number)}. </Text>}
                <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>
                  {label}
                </Text>
                {isSelected && (
                  <Text color="gray"> ({menuInfo[value as string]})</Text>
                )}
              </Box>
            )}
          />
        </Box>
      </Box>
      
      {renderContent()}
      
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>Navigate </Text>
          <Text color="greenBright">↑↓</Text>
          <Text dimColor>  │  Select </Text>
          <Text color="greenBright">Enter</Text>
          <Text dimColor>  │  Back </Text>
          <Text color="greenBright">ESC</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
    </Box>
  );
}

type SettingsCategory = 'main' | 'connection' | 'security' | 'defaults' | 'data';

interface SettingsProps {
  onNavigate: (screen: Screen) => void;
}

export function Settings({ onNavigate }: SettingsProps) {
  const [category, setCategory] = useState<SettingsCategory>('main');
  const [settings, setSettings] = useState(configManager.getSettings());
  const [message, setMessage] = useState('');
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  
  useInput((input, key) => {
    if (key.escape) {
      if (editingField) {
        setEditingField(null);
        setEditValue('');
      } else if (category !== 'main') {
        setCategory('main');
      } else {
        onNavigate('main');
      }
    }
  });
  
  const showMessage = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), TIMING.MESSAGE_DISPLAY_MS);
  };
  
  const updateSetting = <K extends keyof typeof settings>(key: K, value: typeof settings[K]) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    configManager.updateSettings({ [key]: value });
    showMessage('Setting saved');
  };
  
  const handleCategorySelect = (item: { value: string }) => {
    setCategory(item.value as SettingsCategory);
  };
  
  // Type-safe toggle for boolean settings
  type BooleanSettingKey = {
    [K in keyof typeof settings]: typeof settings[K] extends boolean ? K : never
  }[keyof typeof settings];
  
  const handleToggle = (key: BooleanSettingKey) => {
    const current = settings[key];
    updateSetting(key, !current);
  };
  
  const startEditing = (field: string, currentValue: string | number) => {
    setEditingField(field);
    setEditValue(String(currentValue));
  };
  
  // Type-safe edit for string settings
  type StringSettingKey = {
    [K in keyof typeof settings]: typeof settings[K] extends string ? K : never
  }[keyof typeof settings];
  
  // Type-safe edit for number settings
  type NumberSettingKey = {
    [K in keyof typeof settings]: typeof settings[K] extends number ? K : never
  }[keyof typeof settings];
  
  const saveStringEdit = (key: StringSettingKey) => {
    updateSetting(key, editValue);
    setEditingField(null);
    setEditValue('');
  };
  
  const saveNumberEdit = (key: NumberSettingKey) => {
    updateSetting(key, parseInt(editValue) || 0);
    setEditingField(null);
    setEditValue('');
  };
  
  // Main category menu
  const mainMenuItems = [
    { label: 'Connection Settings', value: 'connection', index: 1 },
    { label: 'Security Settings', value: 'security', index: 2 },
    { label: 'Default Values', value: 'defaults', index: 3 },
    { label: 'Data Management', value: 'data', index: 4 },
  ];
  
  return (
    <Box flexDirection="column" padding={1}>
      {/* Header */}
      <Box flexDirection="column">
        <Text bold color="greenBright">███████╗███████╗████████╗████████╗██╗███╗   ██╗ ██████╗ ███████╗</Text>
        <Text bold color="greenBright">██╔════╝██╔════╝╚══██╔══╝╚══██╔══╝██║████╗  ██║██╔════╝ ██╔════╝</Text>
        <Text bold color="greenBright">███████╗█████╗     ██║      ██║   ██║██╔██╗ ██║██║  ███╗███████╗</Text>
        <Text bold color="greenBright">╚════██║██╔══╝     ██║      ██║   ██║██║╚██╗██║██║   ██║╚════██║</Text>
        <Text bold color="greenBright">███████║███████╗   ██║      ██║   ██║██║ ╚████║╚██████╔╝███████║</Text>
        <Text bold color="greenBright">╚══════╝╚══════╝   ╚═╝      ╚═╝   ╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚══════╝</Text>
      </Box>
      
      <Box marginTop={1}>
        <Text dimColor>Configure tool preferences and default behavior.</Text>
      </Box>
      
      {message && (
        <Box marginTop={1}>
          <Text color="green">✓ {message}</Text>
        </Box>
      )}
      
      {/* Main Settings Menu */}
      {category === 'main' && (
        <Box marginTop={1} flexDirection="column">
          <Text color="greenBright">═══════════════════ <Text bold>Settings Menu</Text> ═══════════════════</Text>
          <Box marginY={1}>
            <SelectInput
              items={mainMenuItems}
              onSelect={handleCategorySelect}
              indicatorComponent={({ isSelected }) => (
                <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
              )}
              itemComponent={({ isSelected, label, index }) => (
                <Box>
                  {!isSelected && <Text color="green">{index as number}. </Text>}
                  <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                </Box>
              )}
            />
          </Box>
        </Box>
      )}
      
      {/* Connection Settings */}
      {category === 'connection' && (
        <Box marginTop={1} flexDirection="column">
          <Text color="greenBright">═══════════════════ <Text bold>Connection Settings</Text> ═══════════════════</Text>
          <Box marginY={1} flexDirection="column">
            {editingField === 'defaultPort' ? (
              <Box>
                <Text>Default SSH Port: </Text>
                <Text color="greenBright">▸ </Text>
                <TextInput 
                  value={editValue} 
                  onChange={setEditValue} 
                  onSubmit={() => saveNumberEdit('defaultPort')} 
                />
              </Box>
            ) : (
              <Box>
                <Text dimColor>Default SSH Port: </Text>
                <Text color="greenBright">{settings.defaultPort}</Text>
                <Text dimColor> (Press Enter to edit)</Text>
              </Box>
            )}
            
            {editingField === 'connectionTimeout' ? (
              <Box>
                <Text>Connection Timeout (ms): </Text>
                <Text color="greenBright">▸ </Text>
                <TextInput 
                  value={editValue} 
                  onChange={setEditValue} 
                  onSubmit={() => saveNumberEdit('connectionTimeout')} 
                />
              </Box>
            ) : (
              <Box>
                <Text dimColor>Connection Timeout: </Text>
                <Text color="greenBright">{settings.connectionTimeout}ms</Text>
                <Text dimColor> ({settings.connectionTimeout / 1000}s)</Text>
              </Box>
            )}
            
            {editingField === 'keepAliveInterval' ? (
              <Box>
                <Text>Keep-Alive Interval (ms): </Text>
                <Text color="greenBright">▸ </Text>
                <TextInput 
                  value={editValue} 
                  onChange={setEditValue} 
                  onSubmit={() => saveNumberEdit('keepAliveInterval')} 
                />
              </Box>
            ) : (
              <Box>
                <Text dimColor>Keep-Alive Interval: </Text>
                <Text color="greenBright">{settings.keepAliveInterval}ms</Text>
                <Text dimColor> ({settings.keepAliveInterval / 1000}s)</Text>
              </Box>
            )}
          </Box>
          
          {!editingField && (
            <Box marginTop={1}>
              <SelectInput
                items={[
                  { label: 'Edit Default Port', value: 'defaultPort', index: 1 },
                  { label: 'Edit Connection Timeout', value: 'connectionTimeout', index: 2 },
                  { label: 'Edit Keep-Alive Interval', value: 'keepAliveInterval', index: 3 },
                ]}
                onSelect={(item) => {
                  startEditing(item.value, settings[item.value as keyof typeof settings] as number);
                }}
                indicatorComponent={({ isSelected }) => (
                  <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
                )}
                itemComponent={({ isSelected, label, index }) => (
                  <Box>
                    {!isSelected && <Text color="green">{index as number}. </Text>}
                    <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                  </Box>
                )}
              />
            </Box>
          )}
        </Box>
      )}
      
      {/* Security Settings */}
      {category === 'security' && (
        <Box marginTop={1} flexDirection="column">
          <Text color="greenBright">═══════════════════ <Text bold>Security Settings</Text> ═══════════════════</Text>
          <Box marginY={1} flexDirection="column">
            <Box>
              <Text dimColor>Strict Host Key Checking: </Text>
              <Text color={settings.strictHostKeyChecking ? 'green' : 'yellow'}>
                {settings.strictHostKeyChecking ? 'Enabled' : 'Disabled'}
              </Text>
            </Box>
            <Box marginTop={1}>
              <Text dimColor>When enabled, SSH will verify the remote host's key against known hosts.</Text>
            </Box>
            <Box>
              <Text dimColor>This helps prevent man-in-the-middle attacks but may cause connection</Text>
            </Box>
            <Box>
              <Text dimColor>failures if the host key changes (e.g., after server reinstall).</Text>
            </Box>
          </Box>
          
          <Box marginTop={1}>
            <SelectInput
              items={[
                { label: `${settings.strictHostKeyChecking ? 'Disable' : 'Enable'} Strict Host Key Checking`, value: 'toggle', index: 1 },
              ]}
              onSelect={(item) => {
                if (item.value === 'toggle') {
                  handleToggle('strictHostKeyChecking');
                }
              }}
              indicatorComponent={({ isSelected }) => (
                <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
              )}
              itemComponent={({ isSelected, label, index }) => (
                <Box>
                  {!isSelected && <Text color="green">{index as number}. </Text>}
                  <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                </Box>
              )}
            />
          </Box>
        </Box>
      )}
      
      {/* Default Values */}
      {category === 'defaults' && (
        <Box marginTop={1} flexDirection="column">
          <Text color="greenBright">═══════════════════ <Text bold>Default Values</Text> ═══════════════════</Text>
          <Box marginY={1} flexDirection="column">
            {editingField === 'defaultUsername' ? (
              <Box>
                <Text>Default Username: </Text>
                <Text color="greenBright">▸ </Text>
                <TextInput 
                  value={editValue} 
                  onChange={setEditValue} 
                  onSubmit={() => saveStringEdit('defaultUsername')} 
                />
              </Box>
            ) : (
              <Box>
                <Text dimColor>Default Username: </Text>
                <Text color="greenBright">{settings.defaultUsername}</Text>
              </Box>
            )}
            
            <Box>
              <Text dimColor>Default Auth Method: </Text>
              <Text color="greenBright">{settings.defaultAuthMethod === 'key' ? 'SSH Key' : 'Password'}</Text>
            </Box>
            
            {editingField === 'defaultKeyPath' ? (
              <Box>
                <Text>Default Key Path: </Text>
                <Text color="greenBright">▸ </Text>
                <TextInput 
                  value={editValue} 
                  onChange={setEditValue} 
                  onSubmit={() => saveStringEdit('defaultKeyPath')} 
                />
              </Box>
            ) : (
              <Box>
                <Text dimColor>Default Key Path: </Text>
                <Text color="greenBright">{settings.defaultKeyPath}</Text>
              </Box>
            )}
          </Box>
          
          {!editingField && (
            <Box marginTop={1}>
              <SelectInput
                items={[
                  { label: 'Edit Default Username', value: 'defaultUsername', index: 1 },
                  { label: `Switch to ${settings.defaultAuthMethod === 'key' ? 'Password' : 'SSH Key'}`, value: 'authMethod', index: 2 },
                  { label: 'Edit Default Key Path', value: 'defaultKeyPath', index: 3 },
                ]}
                onSelect={(item) => {
                  if (item.value === 'authMethod') {
                    updateSetting('defaultAuthMethod', settings.defaultAuthMethod === 'key' ? 'password' : 'key');
                  } else if (item.value === 'defaultUsername') {
                    startEditing('defaultUsername', settings.defaultUsername);
                  } else if (item.value === 'defaultKeyPath') {
                    startEditing('defaultKeyPath', settings.defaultKeyPath);
                  }
                }}
                indicatorComponent={({ isSelected }) => (
                  <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
                )}
                itemComponent={({ isSelected, label, index }) => (
                  <Box>
                    {!isSelected && <Text color="green">{index as number}. </Text>}
                    <Text color={isSelected ? 'greenBright' : 'white'} bold={isSelected}>{label}</Text>
                  </Box>
                )}
              />
            </Box>
          )}
        </Box>
      )}
      
      {/* Data Management */}
      {category === 'data' && (
        <Box marginTop={1} flexDirection="column">
          <Text color="greenBright">═══════════════════ <Text bold>Data Management</Text> ═══════════════════</Text>
          <Box marginY={1} flexDirection="column">
            <Box>
              <Text dimColor>Config File: </Text>
              <Text color="greenBright">{configManager.getConfigPath()}</Text>
            </Box>
            <Box>
              <Text dimColor>Saved VPS: </Text>
              <Text color="greenBright">{configManager.getVPSList().length}</Text>
            </Box>
          </Box>
          
          <Box marginTop={1}>
            <SelectInput
              items={[
                { label: 'Reset Settings to Defaults', value: 'reset', index: 1 },
                { label: 'Clear All Data (VPS & Settings)', value: 'clear', index: 2 },
              ]}
              onSelect={(item) => {
                if (item.value === 'reset') {
                  configManager.resetSettings();
                  setSettings(configManager.getSettings());
                  showMessage('Settings reset to defaults');
                } else if (item.value === 'clear') {
                  configManager.clearAllData();
                  setSettings(configManager.getSettings());
                  showMessage('All data cleared');
                }
              }}
              indicatorComponent={({ isSelected }) => (
                <Text color={isSelected ? 'greenBright' : 'gray'}>{isSelected ? '▸ ' : ''}</Text>
              )}
              itemComponent={({ isSelected, label, index }) => (
                <Box>
                  {!isSelected && <Text color="green">{index as number}. </Text>}
                  <Text color={isSelected ? (label.includes('Clear') ? 'red' : 'greenBright') : 'white'} bold={isSelected}>{label}</Text>
                </Box>
              )}
            />
          </Box>
        </Box>
      )}
      
      {/* Footer */}
      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>Navigate </Text>
          <Text color="greenBright">↑↓</Text>
          <Text dimColor>  │  Select </Text>
          <Text color="greenBright">Enter</Text>
          <Text dimColor>  │  Back </Text>
          <Text color="greenBright">ESC</Text>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Need help, feedback, or want to contribute? Visit </Text>
          <Text color="greenBright">{'\u001b]8;;https://github.com/aldevvv/serv1x\u0007Serv1x\u001b]8;;\u0007'}</Text>
        </Box>
      </Box>
    </Box>
  );
}

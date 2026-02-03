#!/usr/bin/env node
import React, { useState } from 'react';
import { render, Box } from 'ink';
import {
  MainMenu,
  AddVPS,
  QuickConnect,
  EditVPS,
  VPSList,
  VPSDetail,
  SecurityCheck,
  Benchmark,
  Guide,
  Settings,
} from './components.js';
import type { Screen } from './types.js';

interface AppState {
  screen: Screen;
  data?: unknown;
}

function App() {
  const [state, setState] = useState<AppState>({ screen: 'main' });
  
  const navigate = (screen: Screen, data?: unknown) => {
    setState({ screen, data });
  };
  
  const renderScreen = () => {
    switch (state.screen) {
      case 'main':
        return <MainMenu onNavigate={navigate} />;
      case 'add-vps':
        return <AddVPS onNavigate={navigate} />;
      case 'quick-connect':
        return <QuickConnect onNavigate={navigate} />;
      case 'edit-vps':
        return <EditVPS vpsId={state.data as string} onNavigate={navigate} />;
      case 'vps-list':
        return <VPSList onNavigate={navigate} />;
      case 'vps-detail':
        return <VPSDetail vpsId={state.data as string} onNavigate={navigate} />;
      case 'security-check':
        return <SecurityCheck vpsId={state.data as string} onNavigate={navigate} />;
      case 'benchmark':
        return <Benchmark vpsId={state.data as string} onNavigate={navigate} />;
      case 'guide':
        return <Guide onNavigate={navigate} />;
      case 'settings':
        return <Settings onNavigate={navigate} />;
      default:
        return <MainMenu onNavigate={navigate} />;
    }
  };
  
  return (
    <Box flexDirection="column">
      {renderScreen()}
    </Box>
  );
}

console.clear();
render(<App />);

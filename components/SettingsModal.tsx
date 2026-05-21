
import React, { useState, useEffect } from 'react';
import type { AppSettings, Station } from '../types';
import { t } from '../services/i18n';
import { trainLines } from '../services/scheduleData';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    settings: AppSettings;
    onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
    currentNickname: string;
    onUpdateNickname: (newNickname: string) => void;
    allStations: Station[];
}

const SettingsToggle: React.FC<{label: string, isEnabled: boolean, onToggle: () => void}> = ({ label, isEnabled, onToggle }) => (
    <div className="flex items-center justify-between">
        <label className="font-medium text-gray-300">{label}</label>
        <button onClick={onToggle} className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${isEnabled ? 'bg-cyan-500' : 'bg-gray-600'}`}>
            <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${isEnabled ? 'translate-x-6' : 'translate-x-1'}`}/>
        </button>
    </div>
);

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onUpdateSettings, currentNickname, onUpdateNickname, allStations }) => {
    const [nickname, setNickname] = useState(currentNickname);

    useEffect(() => {
        setNickname(currentNickname);
    }, [currentNickname]);

    const handleNicknameSave = () => {
        if (nickname.trim()) onUpdateNickname(nickname.trim());
    };

    const handleDownloadOfflineApp = () => {
        const initialLang = settings.language;
        const isRtl = initialLang === 'ar';
        
        // Serialize trainLines to JSON for the offline script to use
        const trainLinesJson = JSON.stringify(trainLines);
        const allStationNamesJson = JSON.stringify(allStations.map(s => s.name).sort());

        const htmlContent = `<!DOCTYPE html>
<html lang="${initialLang}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>Algiers Train (Offline)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&family=Inter:wght@400;500;700&display=swap" rel="stylesheet">
<style>
    :root {
        --bg-color: #111827;
        --card-bg: #1f2937;
        --text-main: #f3f4f6;
        --text-muted: #9ca3af;
        --primary: #06b6d4;
        --primary-hover: #0891b2;
        --accent: #a855f7;
        --danger: #ef4444;
        --success: #22c55e;
        --warning: #eab308;
        --card-border: rgba(255,255,255,0.1);
        --accent-glow-start: #2563eb;
        --accent-glow-end: #3b82f6;
        --accent-glow-border: #60a5fa;
        --font-ar: 'Tajawal', sans-serif;
        --font-en: 'Inter', sans-serif;
    }
    .light-mode {
        --bg-color: #f3f4f6;
        --card-bg: #ffffff;
        --text-main: #111827;
        --text-muted: #6b7280;
        --card-border: rgba(0,0,0,0.1);
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    body {
        background-color: var(--bg-color);
        color: var(--text-main);
        font-family: var(--font-en);
        margin: 0;
        padding: 16px;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background-image: url('https://images.pexels.com/photos/2249033/pexels-photo-2249033.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2');
        background-size: cover;
        background-position: center;
        background-attachment: fixed;
        transition: color 0.3s, background-color 0.3s;
    }
    html[lang="ar"] body { font-family: var(--font-ar); }
    
    body::before {
        content: '';
        position: fixed;
        top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(17, 24, 39, 0.85);
        backdrop-filter: blur(4px);
        z-index: -1;
        transition: background 0.3s;
    }
    .light-mode body::before { background: rgba(243, 244, 246, 0.85); }

    .container { max-width: 800px; margin: 0 auto; width: 100%; position: relative; z-index: 1; }
    
    /* Header */
    .app-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px;
        background: rgba(31, 41, 55, 0.9);
        backdrop-filter: blur(10px);
        border-radius: 16px;
        border: 1px solid var(--card-border);
        margin-bottom: 20px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }
    .light-mode .app-header { background: rgba(255, 255, 255, 0.9); }

    .header-left { display: flex; flex-direction: column; gap: 4px; }
    .header-right { display: flex; align-items: center; gap: 8px; }
    .logo-area { display: flex; align-items: center; gap: 10px; }
    .logo-icon { color: var(--text-main); width: 28px; height: 28px; }
    h1 { font-size: 1.25rem; font-weight: 800; margin: 0; letter-spacing: 0.5px; }
    
    .connection-badge {
        font-size: 0.75rem;
        font-weight: bold;
        padding: 4px 12px;
        border-radius: 9999px;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: all 0.3s ease;
        border: 1px solid transparent;
        width: fit-content;
    }
    .connection-badge.online { background: rgba(34, 197, 94, 0.1); color: #4ade80; border-color: rgba(34, 197, 94, 0.2); }
    .connection-badge.offline { background: rgba(239, 68, 68, 0.1); color: #f87171; border-color: rgba(239, 68, 68, 0.2); }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
    .online .status-dot { background-color: #22c55e; box-shadow: 0 0 8px #22c55e; animation: pulse-green 2s infinite; }
    .offline .status-dot { background-color: #ef4444; box-shadow: 0 0 8px #ef4444; }
    @keyframes pulse-green { 0% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); } 70% { box-shadow: 0 0 0 6px rgba(34, 197, 94, 0); } 100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); } }

    .btn-icon {
        background: rgba(255,255,255,0.05);
        border: 1px solid var(--card-border);
        color: var(--text-muted);
        width: 40px; height: 40px;
        border-radius: 12px;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; transition: all 0.2s;
        font-size: 0.8rem; font-weight: bold;
    }
    .light-mode .btn-icon { background: rgba(0,0,0,0.05); }
    .btn-icon:hover { background: rgba(255,255,255,0.1); color: var(--text-main); transform: translateY(-1px); }

    /* Settings Modal */
    .modal-overlay {
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.6); backdrop-filter: blur(5px);
        z-index: 100; display: none; align-items: center; justify-content: center;
        animation: fadeIn 0.2s ease-out;
    }
    .modal-box {
        background: var(--card-bg);
        width: 90%; max-width: 400px;
        border-radius: 20px; padding: 20px;
        border: 1px solid var(--card-border);
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        max-height: 90vh; overflow-y: auto;
    }
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--card-border); padding-bottom: 15px; }
    .modal-title { font-size: 1.2rem; font-weight: bold; color: var(--primary); }
    .close-btn { background: none; border: none; color: var(--text-muted); font-size: 1.5rem; cursor: pointer; }
    
    .setting-group { margin-bottom: 20px; }
    .setting-group-title { font-size: 0.85rem; font-weight: 700; color: var(--primary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; }
    .setting-item { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .setting-label { font-weight: 500; font-size: 0.95rem; color: var(--text-main); }
    
    .toggle-switch { position: relative; width: 44px; height: 24px; background: #4b5563; border-radius: 99px; transition: 0.3s; cursor: pointer; border: none; }
    .toggle-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 20px; height: 20px; background: #fff; border-radius: 50%; transition: 0.3s; }
    .toggle-switch.active { background: #06b6d4; }
    .toggle-switch.active::after { transform: translateX(20px); }

    select.setting-select { width: 100%; padding: 8px; border-radius: 8px; background: rgba(0,0,0,0.2); color: var(--text-main); border: 1px solid var(--card-border); margin-top: 4px; }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    /* Neon Glow Animations */
    @keyframes neon-glow-box {
        0%, 100% { box-shadow: 0 0 4px var(--accent-glow-start), 0 0 8px var(--accent-glow-start), inset 0 0 4px var(--accent-glow-end); border-color: var(--accent-glow-border); }
        50% { box-shadow: 0 0 8px var(--accent-glow-end), 0 0 16px var(--accent-glow-end), inset 0 0 8px var(--accent-glow-border); border-color: var(--accent-glow-end); }
    }
    .neon-glow-box { animation: neon-glow-box 2s ease-in-out infinite; border-width: 1px; position: relative; z-index: 10; }
    
    @keyframes neon-pulse-red-box {
        0%, 100% {
            box-shadow: 0 0 5px #ef4444, 0 0 10px #ef4444, 0 0 15px #f87171, inset 0 0 5px #f87171;
            border-color: #f87171;
        }
        50% {
            box-shadow: 0 0 10px #f87171, 0 0 20px #f87171, 0 0 30px #fca5a5, inset 0 0 10px #ef4444;
            border-color: #ef4444;
        }
    }
    .neon-pulse-red-box {
        animation: neon-pulse-red-box 1.5s ease-in-out infinite;
        border: 1px solid;
        z-index: 15;
    }
    
    @keyframes neon-pulse-dot {
        0%, 100% {
          transform: scale(1);
          box-shadow: 0 0 4px #ef4444, 0 0 8px #ef4444, 0 0 12px #f87171;
          background-color: #f87171;
        }
        50% {
          transform: scale(1.25);
          box-shadow: 0 0 8px #f87171, 0 0 16px #f87171, 0 0 24px #fca5a5;
          background-color: #fca5a5;
        }
    }
    .neon-pulse-dot {
        animation: neon-pulse-dot 1.5s infinite ease-in-out;
    }

    /* Form */
    .search-card {
        background: rgba(31, 41, 55, 0.8);
        backdrop-filter: blur(12px);
        border-radius: 16px;
        padding: 20px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3);
        border: 1px solid var(--card-border);
        margin-bottom: 24px;
    }
    .light-mode .search-card { background: rgba(255, 255, 255, 0.8); }

    label { display: flex; align-items: center; gap: 6px; font-size: 0.875rem; font-weight: 600; color: var(--primary); margin-bottom: 6px; }
    select, input {
        width: 100%; background: rgba(17, 24, 39, 0.6);
        border: 1px solid #4b5563; color: var(--text-main);
        padding: 12px; border-radius: 10px;
        font-size: 1rem; outline: none; transition: all 0.2s;
    }
    .light-mode select, .light-mode input { background: rgba(255, 255, 255, 0.6); border-color: #e5e7eb; }

    select:focus, input:focus { border-color: var(--primary); box-shadow: 0 0 0 2px rgba(6, 182, 212, 0.2); }
    .station-row { display: flex; gap: 10px; align-items: flex-end; margin-bottom: 12px; }
    .swap-btn {
        height: 48px; width: 48px; flex-shrink: 0;
        background: rgba(55, 65, 81, 0.8);
        border: 1px solid #4b5563; border-radius: 10px;
        color: var(--primary); cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: all 0.2s;
    }
    .light-mode .swap-btn { background: white; border-color: #e5e7eb; }
    .swap-btn:hover { background: #4b5563; color: white; border-color: var(--primary); }
    
    .location-btn {
        background: #374151; border: none; color: var(--primary);
        padding: 4px 10px; border-radius: 6px; cursor: pointer;
        display: flex; align-items: center; gap: 4px; font-size: 0.75rem;
        margin-left: auto; transition: background 0.2s;
    }
    .light-mode .location-btn { background: #e5e7eb; }
    .location-btn:hover { background: #4b5563; color: white; }
    .location-btn:disabled { opacity: 0.5; cursor: wait; }
    
    .search-btn {
        width: 100%; background: linear-gradient(to right, var(--primary), #3b82f6);
        color: white; border: none; padding: 14px;
        border-radius: 10px; font-weight: bold; font-size: 1rem;
        cursor: pointer; margin-top: 16px; text-transform: uppercase;
        letter-spacing: 0.5px; transition: opacity 0.2s;
        box-shadow: 0 4px 12px rgba(6, 182, 212, 0.3);
    }
    .search-btn:active { opacity: 0.9; transform: scale(0.98); }
    
    .quick-btn {
        background: rgba(75, 85, 99, 0.8); color: white; border:none;
        padding: 8px 12px; border-radius: 8px; font-size: 0.85rem; font-weight: 600;
        cursor: pointer; width: 100%; transition: 0.2s; margin-bottom: 8px;
    }
    .quick-btn:hover { background: #4b5563; }

    /* Cards */
    .card-base {
        background: rgba(31, 41, 55, 0.8);
        backdrop-filter: blur(8px);
        border: 1px solid var(--card-border);
        border-radius: 12px;
        padding: 16px;
        margin-bottom: 16px;
        position: relative;
        padding-top: 24px;
        animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .light-mode .card-base { background: rgba(255, 255, 255, 0.8); }
    
    .badge-top {
        position: absolute; top: -1px; left: 50%; transform: translateX(-50%);
        font-size: 0.75rem; font-weight: bold; padding: 4px 16px;
        border-radius: 0 0 8px 8px; color: white; box-shadow: 0 4px 6px rgba(0,0,0,0.3);
        white-space: nowrap; z-index: 5;
    }
    .badge-next { background: linear-gradient(to right, #2563eb, #3b82f6); }
    .badge-trip { background: #ef4444; }

    .trip-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
    .train-info { display: flex; align-items: center; gap: 8px; font-size: 1.1rem; font-weight: bold; color: var(--text-main); }
    .note-badge { font-size: 0.7rem; padding: 2px 6px; border-radius: 4px; font-weight: bold; }
    .note-1 { background: rgba(234, 179, 8, 0.2); color: #fde047; }
    .note-2 { background: rgba(34, 197, 94, 0.2); color: #86efac; }
    .note-star { background: rgba(59, 130, 246, 0.2); color: #93c5fd; }
    .light-mode .note-1 { color: #d97706; }
    .light-mode .note-2 { color: #16a34a; }
    .light-mode .note-star { color: #2563eb; }
    
    .trip-times { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; }
    .time-col { text-align: center; }
    .time-label { font-size: 0.75rem; color: var(--text-muted); }
    .time-val { font-size: 1.25rem; font-weight: bold; font-family: monospace; color: var(--text-main); }
    
    .timeline { flex-grow: 1; height: 1px; background: #4b5563; margin: 0 16px; position: relative; }
    .timeline::before, .timeline::after { content: ''; position: absolute; top: -3px; width: 8px; height: 8px; border-radius: 50%; }
    .timeline::before { left: 0; background: var(--primary); }
    .timeline::after { right: 0; background: var(--text-muted); }
    
    /* Interchange */
    .interchange-card { border-color: rgba(168, 85, 247, 0.5); }
    .interchange-divider { display: flex; align-items: center; gap: 8px; margin: 12px 0; color: #d8b4fe; font-size: 0.85rem; font-weight: bold; justify-content: center; }
    .light-mode .interchange-divider { color: #9333ea; }
    .interchange-divider::before, .interchange-divider::after { content: ''; height: 1px; background: rgba(168, 85, 247, 0.3); flex-grow: 1; }
    .leg-row { background: rgba(0,0,0,0.2); padding: 8px 12px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
    .light-mode .leg-row { background: rgba(0,0,0,0.05); }
    
    /* Progress Bar for My Trip */
    .progress-container { position: absolute; top: 50%; left: 0; width: 100%; transform: translateY(-50%); }
    .progress-dot { width: 8px; height: 8px; background: #ef4444; border-radius: 50%; position: absolute; top: 50%; transform: translate(-50%, -50%); box-shadow: 0 0 8px #ef4444; z-index: 2; }
    .next-station-tag { 
        position: absolute; 
        bottom: 14px; 
        left: 50%; 
        transform: translateX(-50%); 
        background: rgba(17, 24, 39, 0.95); 
        color: #67e8f9; 
        padding: 2px 8px; 
        border-radius: 4px; 
        font-size: 0.65rem; 
        white-space: nowrap; 
        border: 1px solid #06b6d4;
        box-shadow: 0 2px 4px rgba(0,0,0,0.5);
        z-index: 20;
    }

    .empty-state { text-align: center; color: var(--text-muted); padding: 40px 0; }
    .icon-sm { width: 18px; height: 18px; }
    
    .fab { position: fixed; width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; box-shadow: 0 4px 12px rgba(0,0,0,0.3); z-index: 40; cursor: pointer; transition: transform 0.2s; }
    .fab:hover { transform: scale(1.05); }
    .fab-chat { bottom: 24px; right: 24px; background: linear-gradient(135deg, #ec4899, #8b5cf6); }
    .fab-assistant { bottom: 90px; right: 24px; background: linear-gradient(135deg, #10b981, #3b82f6); }

</style>
</head>
<body>
    <!-- Settings Modal -->
    <div id="settingsModal" class="modal-overlay">
        <div class="modal-box">
            <div class="modal-header">
                <span class="modal-title" data-t="settings">Settings</span>
                <button class="close-btn" onclick="toggleSettings()">&times;</button>
            </div>
            
            <div class="setting-group">
                <div class="setting-group-title" data-t="appearance">Appearance</div>
                <div class="setting-item">
                    <span class="setting-label" data-t="theme">Theme</span>
                    <div style="display:flex; gap:8px;">
                         <button onclick="setTheme('dark')" class="toggle-switch" id="themeToggle" style="width:auto; padding:4px 12px; height:auto; border-radius:8px; background:#374151; color:white;" data-t="dark">Dark</button>
                         <button onclick="setTheme('light')" class="toggle-switch" id="themeToggleLight" style="width:auto; padding:4px 12px; height:auto; border-radius:8px; background:#e5e7eb; color:black;" data-t="light">Light</button>
                    </div>
                </div>
                <div class="setting-item">
                    <span class="setting-label" data-t="language">Language</span>
                    <select onchange="changeLang(this.value)" id="langSelect" class="setting-select" style="width:auto;">
                        <option value="ar">العربية</option>
                        <option value="fr">Français</option>
                        <option value="en">English</option>
                    </select>
                </div>
                <div class="setting-item">
                    <span class="setting-label" data-t="searchResultGlow">Glow Effect</span>
                    <button class="toggle-switch active" id="glowToggle" onclick="toggleSetting('showGlow')"></button>
                </div>
            </div>

            <div class="setting-group">
                <div class="setting-group-title" data-t="preferences">Preferences</div>
                <div class="setting-item">
                    <span class="setting-label" data-t="showChatButton">Show Chat</span>
                    <button class="toggle-switch active" id="chatToggle" onclick="toggleSetting('showChat')"></button>
                </div>
                <div class="setting-item">
                     <span class="setting-label" data-t="companionReminders">Travel Companion</span>
                     <button class="toggle-switch active" id="companionToggle" onclick="toggleSetting('showCompanion')"></button>
                </div>
            </div>

             <div class="setting-group">
                <div class="setting-group-title" data-t="personalization">Personalization</div>
                <div style="margin-bottom:8px;">
                    <span class="setting-label" data-t="home">Home Station</span>
                    <select id="homeStationSelect" class="setting-select" onchange="saveStation('home', this.value)">
                         <option value="">...</option>
                    </select>
                </div>
                 <div>
                    <span class="setting-label" data-t="work">Work Station</span>
                    <select id="workStationSelect" class="setting-select" onchange="saveStation('work', this.value)">
                         <option value="">...</option>
                    </select>
                </div>
            </div>
        </div>
    </div>

    <div class="container">
        <header class="app-header">
            <div class="header-left">
                <div class="logo-area">
                    <svg class="logo-icon" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M11.905 2.014a.75.75 0 01.89 0l4.25 2.5a.75.75 0 01.355.65V15a.75.75 0 01-.75.75h-1.5a.75.75 0 01-.75-.75v-1.5a.75.75 0 00-.75-.75H7.5a.75.75 0 00-.75.75V15a.75.75 0 01-.75-.75H4.5a.75.75 0 01-.75-.75V5.164a.75.75 0 01.356-.65l4.25-2.5a.75.75 0 01.5-.164h3.55a.75.75 0 01.5.164zM10 4.5a.75.75 0 00-.75.75v2a.75.75 0 001.5 0v-2A.75.75 0 0010 4.5zM3.5 17.5a1 1 0 100-2 1 1 0 000 2zM16.5 17.5a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd" />
                        <path d="M4.5 16a.5.5 0 000 1h11a.5.5 0 000-1H4.5z" />
                    </svg>
                    <h1 data-t="appName">Algiers Train</h1>
                </div>
                <div id="connection-status" class="connection-badge offline">
                    <span class="status-dot"></span>
                    <span class="status-text">Offline</span>
                </div>
            </div>
            <div class="header-right">
                <button class="btn-icon" onclick="toggleSettings()">
                    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066 2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                </button>
            </div>
        </header>

        <div class="search-card">
            <div class="station-row">
                <div style="flex-grow:1">
                    <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                        <label><svg class="icon-sm" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg> <span data-t="departureStation">From</span></label>
                        <button class="location-btn" onclick="findNearest()"><svg class="icon-sm" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" /></svg> <span id="gpsText" data-t="findNearest">Nearest</span></button>
                    </div>
                    <select id="dep"><option value="">...</option></select>
                </div>
                <button class="swap-btn" onclick="swapStations()"><svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <div style="margin-bottom:12px">
                <label><svg class="icon-sm" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg> <span data-t="arrivalStation">To</span></label>
                <select id="arr"><option value="">...</option></select>
            </div>
            <div>
                <label><svg class="icon-sm" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg> <span data-t="tripDate">Date</span></label>
                <input type="date" id="date">
            </div>
            <div id="quick-actions" style="display:flex; gap:8px; margin-top:12px;">
                <!-- Quick buttons injected here -->
            </div>
            <button class="search-btn" onclick="search()" data-t="searchTrips">SEARCH TRIPS</button>
        </div>
        
        <div id="results"></div>
    </div>
    
    <div id="fab-container"></div>

<script>
const trainLines = ${trainLinesJson};
const allStationsList = ${allStationNamesJson};
const translations = {
    ar: { appName: 'قطارات الجزائر', departureStation: 'محطة الانطلاق', arrivalStation: 'محطة الوصول', tripDate: 'تاريخ الرحلة', searchTrips: 'بحث عن الرحلات', noTrips: 'لا توجد رحلات متاحة', departure: 'الانطلاق', arrival: 'الوصول', duration: 'المدة', nextTrip: 'الرحلة القادمة', changeAt: 'تغيير في', wait: 'انتظار', leg1: 'قطار 1', leg2: 'قطار 2', findNearest: 'أقرب محطة', locating: 'بحث...', geoError: 'خطأ', found: 'وجدنا', online: 'متصل', offline: 'منفصل', myTrip: 'رحلتي الحالية', nextStation: 'التالية', settings: 'الإعدادات', language: 'اللغة', theme: 'المظهر', appearance: 'المظهر', preferences: 'التفضيلات', personalization: 'تخصيص', home: 'المنزل', work: 'العمل', light: 'فاتح', dark: 'داكن', showChatButton: 'إظهار الدردشة', companionReminders: 'رفيق السفر', searchResultGlow: 'توهج النتائج' },
    fr: { appName: 'Trains d\\'Alger', departureStation: 'Gare de départ', arrivalStation: 'Gare d\\'arrivée', tripDate: 'Date du voyage', searchTrips: 'Rechercher', noTrips: 'Aucun voyage trouvé', departure: 'Départ', arrival: 'Arrivée', duration: 'Durée', nextTrip: 'Prochain Train', changeAt: 'Changer à', wait: 'Attente', leg1: 'Train 1', leg2: 'Train 2', findNearest: 'Plus proche', locating: '...', geoError: 'Erreur', found: 'Trouvé', online: 'Connecté', offline: 'Hors ligne', myTrip: 'Mon Voyage', nextStation: 'Prochaine', settings: 'Paramètres', language: 'Langue', theme: 'Thème', appearance: 'Apparence', preferences: 'Préférences', personalization: 'Personnalisation', home: 'Domicile', work: 'Travail', light: 'Clair', dark: 'Sombre', showChatButton: 'Afficher Chat', companionReminders: 'Compagnon', searchResultGlow: 'Lueur Résultats' },
    en: { appName: 'Algiers Train', departureStation: 'Departure', arrivalStation: 'Arrival', tripDate: 'Trip Date', searchTrips: 'Search Trips', noTrips: 'No trips found', departure: 'Departure', arrival: 'Arrival', duration: 'Duration', nextTrip: 'Next Trip', changeAt: 'Change at', wait: 'Wait', leg1: 'Train 1', leg2: 'Train 2', findNearest: 'Nearest', locating: 'Locating...', geoError: 'Error', found: 'Found', online: 'Online', offline: 'Offline', myTrip: 'My Current Trip', nextStation: 'Next', settings: 'Settings', language: 'Language', theme: 'Theme', appearance: 'Appearance', preferences: 'Preferences', personalization: 'Personnalisation', home: 'Home', work: 'Work', light: 'Light', dark: 'Dark', showChatButton: 'Show Chat', companionReminders: 'Travel Companion', searchResultGlow: 'Result Glow' }
};

let appSettings = JSON.parse(localStorage.getItem('offlineSettings')) || {
    theme: 'dark',
    language: '${initialLang}',
    showGlow: true,
    showChat: true,
    showCompanion: true,
    homeStation: '',
    workStation: ''
};

function saveSettings() { localStorage.setItem('offlineSettings', JSON.stringify(appSettings)); }
function updateStatus() { const el = document.getElementById('connection-status'); const txt = el.querySelector('.status-text'); if (navigator.onLine) { txt.textContent = translations[appSettings.language].online; el.className = 'connection-badge online'; } else { txt.textContent = translations[appSettings.language].offline; el.className = 'connection-badge offline'; } }
window.addEventListener('online', updateStatus); window.addEventListener('offline', updateStatus);
function t(key) { return translations[appSettings.language][key] || key; }
function timeToMinutes(time) { if(!time) return 0; const [h,m] = time.split(':').map(Number); return h*60+m; }
function formatDuration(mins) { if(mins<0) mins+=1440; const h=Math.floor(mins/60), m=mins%60; return appSettings.language==='ar' ? \`\${h>0?h+'سا ':''}\${m}د\` : \`\${h>0?h+'h ':''}\${m}min\`; }
function getNoteClass(note) { if(note.includes('1')) return 'note-1'; if(note.includes('2')) return 'note-2'; return 'note-star'; }

function toggleSettings() { const m = document.getElementById('settingsModal'); m.style.display = m.style.display==='flex'?'none':'flex'; }
function setTheme(tm) { appSettings.theme=tm; saveSettings(); applyTheme(); }
function applyTheme() { 
    if(appSettings.theme==='dark') document.documentElement.classList.remove('light-mode'); 
    else document.documentElement.classList.add('light-mode');
}
function changeLang(ln) { appSettings.language=ln; saveSettings(); updateLang(); }
function updateLang() {
    const l = appSettings.language;
    document.documentElement.lang = l; document.documentElement.dir = l==='ar'?'rtl':'ltr';
    document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.getAttribute('data-t')));
    document.getElementById('langSelect').value = l;
    updateStatus(); renderQuickButtons();
    if(document.getElementById('dep').value) search();
}
function toggleSetting(key) {
    appSettings[key] = !appSettings[key]; saveSettings();
    document.getElementById(key==='showGlow'?'glowToggle':key==='showChat'?'chatToggle':'companionToggle').classList.toggle('active', appSettings[key]);
    if(key==='showChat') renderFabs();
    if(key==='showGlow' && document.getElementById('dep').value) search();
}
function saveStation(type, val) { 
    if(type==='home') appSettings.homeStation=val; else appSettings.workStation=val;
    saveSettings(); renderQuickButtons();
}

function renderQuickButtons() {
    const q = document.getElementById('quick-actions');
    q.innerHTML = '';
    if(appSettings.homeStation && appSettings.workStation) {
        const b1 = document.createElement('button'); b1.className='quick-btn';
        b1.innerHTML = \`🏠 \${t('home')} → 🏢 \${t('work')}\`;
        b1.onclick = () => { document.getElementById('dep').value=appSettings.homeStation; document.getElementById('arr').value=appSettings.workStation; search(); };
        q.appendChild(b1);
        const b2 = document.createElement('button'); b2.className='quick-btn';
        b2.innerHTML = \`🏢 \${t('work')} → 🏠 \${t('home')}\`;
        b2.onclick = () => { document.getElementById('dep').value=appSettings.workStation; document.getElementById('arr').value=appSettings.homeStation; search(); };
        q.appendChild(b2);
    }
}

function renderFabs() {
    const c = document.getElementById('fab-container'); c.innerHTML = '';
    if(appSettings.showChat) {
        const chat = document.createElement('div'); chat.className='fab fab-chat';
        chat.innerHTML = '<svg width="24" height="24" fill="currentColor" viewBox="0 0 20 20"><path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z"/><path d="M15 7v2a4 4 0 01-4 4H9.828l-1.766 1.767c.28.149.599.233.938.233h2l3 3v-3h2a2 2 0 002-2V9a2 2 0 00-2-2h-1z"/></svg>';
        chat.onclick = () => alert(t('offline') + ': Chat not available');
        c.appendChild(chat);
        
        const asst = document.createElement('div'); asst.className='fab fab-assistant';
        asst.innerHTML = '<svg width="24" height="24" fill="currentColor" viewBox="0 0 20 20"><path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z"/></svg>';
        asst.onclick = () => alert(t('offline') + ': AI not available');
        c.appendChild(asst);
    }
}

function getDistance(lat1, lon1, lat2, lon2) {
  const R=6371, dLat=(lat2-lat1)*(Math.PI/180), dLon=(lon2-lon1)*(Math.PI/180);
  const a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(lat1*(Math.PI/180))*Math.cos(lat2*(Math.PI/180))*Math.sin(dLon/2)*Math.sin(dLon/2);
  return R*(2*Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
}

function findNearest() {
    const btn = document.querySelector('.location-btn'), txt = document.getElementById('gpsText');
    txt.textContent = t('locating'); btn.disabled = true;
    navigator.geolocation.getCurrentPosition(pos => {
        const {latitude, longitude} = pos.coords;
        let closest=null, min=Infinity;
        trainLines.forEach(l => l.directions.forEach(d => d.stations.forEach(s => {
            const dist = getDistance(latitude, longitude, s.lat, s.lon);
            if(dist<min) { min=dist; closest=s.name; }
        })));
        if(closest) {
            document.getElementById('dep').value = closest;
            txt.textContent = closest;
        } else txt.textContent = t('geoError');
        setTimeout(() => { txt.textContent = t('findNearest'); btn.disabled=false; }, 2000);
    }, () => { txt.textContent = t('geoError'); setTimeout(() => { txt.textContent = t('findNearest'); btn.disabled=false; }, 2000); }, {enableHighAccuracy:true});
}

const renderTripHtml = (tr) => {
    if(tr.type === 'direct') {
        return \`
            <div class="trip-header">
                <div class="train-info">
                    <span>\${tr.num}</span>
                    <span class="note-badge \${getNoteClass(tr.note)}">\${tr.note}</span>
                </div>
                <span style="color:var(--accent-glow-border); font-weight:bold">\${tr.duration}</span>
            </div>
            <div class="trip-times">
                <div class="time-col"><div class="time-label">\${t('departure')}</div><div class="time-val">\${tr.dep}</div></div>
                <div class="timeline"></div>
                <div class="time-col"><div class="time-label">\${t('arrival')}</div><div class="time-val">\${tr.arr}</div></div>
            </div>
        \`;
    } else {
        return \`
             <div class="trip-header">
                 <div style="font-size:1rem; font-weight:bold; color:#d8b4fe; display:flex; gap:6px; align-items:center">
                    <svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
                    \${tr.hub}
                 </div>
                 <span style="color:#d8b4fe; font-weight:bold">\${tr.duration}</span>
             </div>
             <div class="leg-row">
                <span style="font-weight:bold;color:var(--primary);font-size:0.8rem">\${t('leg1')}</span>
                <div style="font-family:monospace;font-weight:bold;color:var(--text-main)">\${tr.l1.dep} → \${tr.l1.arr}</div>
             </div>
             <div class="interchange-divider">
                <span>⌛ \${t('wait')}: \${tr.wait}</span>
             </div>
             <div class="leg-row">
                <span style="font-weight:bold;color:var(--primary);font-size:0.8rem">\${t('leg2')}</span>
                <div style="font-family:monospace;font-weight:bold;color:var(--text-main)">\${tr.l2.dep} → \${tr.l2.arr}</div>
             </div>
        \`;
    }
};

function search() {
    const dep = document.getElementById('dep').value;
    const arr = document.getElementById('arr').value;
    const dateVal = document.getElementById('date').value;
    const res = document.getElementById('results');
    res.innerHTML = '';
    
    if(!dep || !arr || dep===arr) return;
    
    const findDirect = (s, e) => {
        let found = [];
        trainLines.forEach(l => l.directions.forEach(d => {
            const names = d.stations.map(st=>st.name);
            const dIdx = names.indexOf(s), aIdx = names.indexOf(e);
            if(dIdx!==-1 && aIdx!==-1 && dIdx<aIdx) {
                d.trips.forEach(tr => {
                    if(tr.times[dIdx] && tr.times[aIdx]) {
                        // Capture stops for next station logic
                        const stops = [];
                        for(let i=dIdx; i<=aIdx; i++) {
                            if(tr.times[i]) stops.push({name: d.stations[i].name, time: tr.times[i], mins: timeToMinutes(tr.times[i])});
                        }
                        
                        found.push({
                            type: 'direct', num: tr.trainNumber, note: tr.notes,
                            dep: tr.times[dIdx], arr: tr.times[aIdx],
                            dm: timeToMinutes(tr.times[dIdx]), am: timeToMinutes(tr.times[aIdx]),
                            line: l.name, dir: d.name,
                            duration: formatDuration(timeToMinutes(tr.times[aIdx])-timeToMinutes(tr.times[dIdx])),
                            stops: stops
                        });
                    }
                });
            }
        }));
        return found;
    };
    
    let trips = findDirect(dep, arr);
    
    if(trips.length === 0) {
        const hubs = ['الحراش', 'بئر توتة', 'جسر قسنطينة', 'آغا', 'الجزائر'];
        hubs.forEach(hub => {
            if(hub===dep || hub===arr) return;
            const leg1 = findDirect(dep, hub);
            const leg2 = findDirect(hub, arr);
            leg1.forEach(l1 => {
                const validL2 = leg2.filter(l2 => {
                    let w = l2.dm - l1.am; if(w<0) w+=1440;
                    return w>=10 && w<=240;
                }).sort((a,b) => {
                     let wa = a.dm - l1.am; if(wa<0) wa+=1440;
                     let wb = b.dm - l1.am; if(wb<0) wb+=1440;
                     return wa-wb;
                });
                if(validL2.length>0) {
                    const l2 = validL2[0];
                    let total = l2.am - l1.dm; if(total<0) total+=1440;
                    let wait = l2.dm - l1.am; if(wait<0) wait+=1440;
                    trips.push({
                        type: 'interchange', hub, l1, l2,
                        dep: l1.dep, arr: l2.arr,
                        dm: l1.dm, duration: formatDuration(total), wait: formatDuration(wait),
                        l1: l1, l2: l2
                    });
                }
            });
        });
    }
    
    // Sort all trips by departure time
    trips.sort((a,b) => a.dm - b.dm);
    
    if(trips.length===0) { res.innerHTML = \`<div class="empty-state">\${t('noTrips')}</div>\`; return; }
    
    const now = new Date();
    const nowMins = now.getHours()*60 + now.getMinutes();
    const isToday = dateVal === now.toISOString().split('T')[0];
    
    let activeTrip = null;
    let nextTrip = null;
    let remainingTrips = [];

    if (isToday) {
        // Priority 1: Find Active Trip
        activeTrip = trips.find(t => {
            let currentMins = nowMins;
            // Handle rollover if it's an overnight trip and we are currently after midnight
            if (t.am < t.dm && currentMins < t.am) currentMins += 1440;
            return t.dm <= currentMins && t.am > currentMins;
        });

        // Priority 2: Find Next Trip
        nextTrip = trips.find(t => t !== activeTrip && t.dm > nowMins);

        // Priority 3: All others remaining chronologically
        remainingTrips = trips.filter(t => t !== activeTrip && t !== nextTrip);
    } else {
        remainingTrips = trips;
    }
    
    // RENDER LOGIC
    
    // 1. Render Active Trip (Red Neon)
    if (activeTrip) {
        const tData = activeTrip;
        let currentMins = nowMins;
        if (tData.am < tData.dm && currentMins < tData.am) currentMins += 1440;
        
        const totalMins = tData.am - tData.dm;
        const elapsed = Math.max(0, currentMins - tData.dm);
        const progress = Math.min(100, (elapsed / totalMins) * 100);
        
        // Logic to find the *Next Station* based on current time
        let nextStName = '';
        if(tData.type === 'direct') {
             const ns = tData.stops.find(s => s.mins > currentMins);
             if(ns) nextStName = ns.name;
        } else {
             if (currentMins < tData.l1.am) {
                  const ns = tData.l1.stops.find(s => s.mins > currentMins);
                  if(ns) nextStName = ns.name;
             } else if (currentMins < tData.l2.dm) {
                  nextStName = tData.hub + " (" + t('wait') + ")";
             } else {
                  const ns = tData.l2.stops.find(s => s.mins > currentMins);
                  if(ns) nextStName = ns.name;
             }
        }
        
        const card = document.createElement('div');
        card.className = 'card-base neon-pulse-red-box';
        card.innerHTML = \`
            <div class="badge-top badge-trip">\${t('myTrip')}</div>
            <div class="trip-header">
                <div class="train-info">
                     <svg class="icon-sm" fill="currentColor" viewBox="0 0 20 20"><path d="M17.293 4.293A8 8 0 016.707 14.828a8 8 0 01-5.414-5.414A8 8 0 0114.828 2.707a1 1 0 012.485 1.085 1 1 0 01-1.085 2.485zM10 5a5 5 0 100 10 5 5 0 000-10z" clip-rule="evenodd"/><path d="M12.293 7.293a1 1 0 011.414 0l2 2a1 1 0 01-1.414 1.414L13 9.414V13a1 1 0 11-2 0V9.414l-1.293 1.293a1 1 0 01-1.414-1.414l2-2z"/></svg>
                     \${tData.type==='direct' ? tData.num : tData.l1.num + ' / ' + tData.l2.num}
                </div>
                <span style="color:#fca5a5;font-weight:bold">\${tData.duration}</span>
            </div>
            <div class="trip-times">
                <div class="time-col"><div class="time-label">\${t('departure')}</div><div class="time-val">\${tData.dep}</div></div>
                <div class="timeline" style="margin:0 20px">
                     <div class="progress-container">
                        <div class="timeline" style="margin:0; width:100%; background:#374151"></div>
                        <div class="progress-dot" style="\${appSettings.language==='ar' ? 'right' : 'left'}:\${progress}%">
                             \${nextStName ? \`<div class="next-station-tag">\${t('nextStation')}: \${nextStName}</div>\` : ''}
                        </div>
                     </div>
                </div>
                <div class="time-col"><div class="time-label">\${t('arrival')}</div><div class="time-val">\${tData.arr}</div></div>
            </div>
        \`;
        res.appendChild(card);
    }

    // 2. Render Next Trip Card (Blue Neon)
    if (nextTrip) {
        const card = document.createElement('div');
        card.className = \`card-base \${nextTrip.type==='interchange' ? 'interchange-card' : ''} \${appSettings.showGlow ? 'neon-glow-box' : ''}\`;
        card.innerHTML = \`<div class="badge-top badge-next">\${t('nextTrip')}</div>\` + renderTripHtml(nextTrip);
        res.appendChild(card);
    }

    // 3. Render Remaining Trips
    remainingTrips.forEach((tr, i) => {
        const card = document.createElement('div');
        card.className = \`card-base \${tr.type==='interchange' ? 'interchange-card' : ''}\`;
        card.style.animationDelay = (i * 0.05) + 's';
        card.innerHTML = renderTripHtml(tr);
        res.appendChild(card);
    });
    
    if(!activeTrip && !nextTrip && remainingTrips.length === 0) {
         res.innerHTML = \`<div class="empty-state">\${t('noTrips')}</div>\`;
    } else {
         res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function swapStations() { const d=document.getElementById('dep'), a=document.getElementById('arr'), t=d.value; d.value=a.value; a.value=t; search(); }
setInterval(() => { const res = document.getElementById('results'); if(res && res.hasChildNodes() && document.getElementById('dep').value) search(); }, 15000);

(function init(){
    const dS=document.getElementById('dep'), aS=document.getElementById('arr');
    allStationsList.forEach(s=>{ dS.add(new Option(s,s)); aS.add(new Option(s,s)); });
    document.getElementById('date').value=new Date().toISOString().split('T')[0];
    
    // Restore settings
    applyTheme();
    document.getElementById('glowToggle').classList.toggle('active', appSettings.showGlow);
    document.getElementById('chatToggle').classList.toggle('active', appSettings.showChat);
    document.getElementById('companionToggle').classList.toggle('active', appSettings.showCompanion);
    
    // Fill station selects in settings
    const hS=document.getElementById('homeStationSelect'), wS=document.getElementById('workStationSelect');
    allStationsList.forEach(s=>{ hS.add(new Option(s,s)); wS.add(new Option(s,s)); });
    hS.value = appSettings.homeStation; wS.value = appSettings.workStation;
    
    updateLang(); renderFabs();
})();
</script>
</body>
</html>`;

        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `algiers-train-offline-${initialLang}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] bg-gray-900/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-gray-700" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-700 flex justify-between items-center sticky top-0 bg-gray-800 z-10">
                    <h2 className="text-xl font-bold text-white">{t('settings', settings.language)}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl">&times;</button>
                </div>
                
                <div className="p-6 space-y-6">
                    {/* Offline Section - Prominent */}
                     <div className="bg-gradient-to-br from-gray-800 to-gray-700 p-4 rounded-xl border border-cyan-500/30 neon-glow-box">
                        <div className="flex flex-col items-center text-center mb-4">
                            <div className="p-3 bg-gray-700 rounded-full mb-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                            </div>
                            <h3 className="text-lg font-bold text-white mb-1">{t('offlineUsage', settings.language)}</h3>
                            <p className="text-sm text-gray-400 mb-3">{t('downloadOfflineDesc', settings.language)}</p>
                            <button 
                                onClick={handleDownloadOfflineApp}
                                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                            >
                                <span>{t('downloadSchedulesHtml', settings.language)}</span>
                            </button>
                        </div>
                    </div>

                    {/* Profile Section */}
                    <section className="space-y-3">
                        <h3 className="text-sm font-semibold text-cyan-400 uppercase tracking-wider">{t('profile', settings.language)}</h3>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-1">{t('nickname', settings.language)}</label>
                            <div className="flex gap-2">
                                <input 
                                    type="text" 
                                    value={nickname} 
                                    onChange={(e) => setNickname(e.target.value)}
                                    className="flex-grow bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-cyan-500"
                                />
                                <button onClick={handleNicknameSave} className="bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded-lg font-medium transition-colors">{t('save', settings.language)}</button>
                            </div>
                        </div>
                    </section>
                    
                     {/* Appearance */}
                    <section className="space-y-3">
                        <h3 className="text-sm font-semibold text-cyan-400 uppercase tracking-wider">{t('appearance', settings.language)}</h3>
                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">{t('theme', settings.language)}</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button onClick={() => onUpdateSettings({ theme: 'light' })} className={`py-2 rounded-lg border ${settings.theme === 'light' ? 'bg-gray-200 text-black border-cyan-500' : 'bg-gray-700 border-transparent'}`}>{t('light', settings.language)}</button>
                                    <button onClick={() => onUpdateSettings({ theme: 'dark' })} className={`py-2 rounded-lg border ${settings.theme === 'dark' ? 'bg-gray-900 text-white border-cyan-500' : 'bg-gray-700 border-transparent'}`}>{t('dark', settings.language)}</button>
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">{t('accentColor', settings.language)}</label>
                                <div className="flex gap-3">
                                    {['blue', 'purple', 'green'].map(color => (
                                        <button 
                                            key={color}
                                            onClick={() => onUpdateSettings({ accentColor: color as AppSettings['accentColor'] })}
                                            className={`w-8 h-8 rounded-full border-2 \${settings.accentColor === color ? 'border-white scale-110' : 'border-transparent'}`}
                                            style={{ backgroundColor: color === 'blue' ? '#3b82f6' : color === 'purple' ? '#a855f7' : '#22c55e' }}
                                        />
                                    ))}
                                </div>
                            </div>
                            
                            <SettingsToggle 
                                label={t('buttonGlowEffect', settings.language)} 
                                isEnabled={settings.buttonGlowEffect} 
                                onToggle={() => onUpdateSettings({ buttonGlowEffect: !settings.buttonGlowEffect })} 
                            />
                             <SettingsToggle 
                                label={t('searchResultGlow', settings.language)} 
                                isEnabled={settings.searchResultGlowEffect} 
                                onToggle={() => onUpdateSettings({ searchResultGlowEffect: !settings.searchResultGlowEffect })} 
                            />
                        </div>
                    </section>

                    {/* Preferences */}
                    <section className="space-y-3">
                         <h3 className="text-sm font-semibold text-cyan-400 uppercase tracking-wider">{t('preferences', settings.language)}</h3>
                         <div className="space-y-3">
                             <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">{t('language', settings.language)}</label>
                                <select 
                                    value={settings.language} 
                                    onChange={(e) => onUpdateSettings({ language: e.target.value as Language })}
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"
                                >
                                    <option value="ar">العربية</option>
                                    <option value="fr">Français</option>
                                    <option value="en">English</option>
                                </select>
                             </div>
                             
                              <SettingsToggle 
                                label={t('showChatButton', settings.language)} 
                                isEnabled={settings.showChatButton} 
                                onToggle={() => onUpdateSettings({ showChatButton: !settings.showChatButton })} 
                            />
                             <SettingsToggle 
                                label={t('companionReminders', settings.language)} 
                                isEnabled={settings.companionReminders} 
                                onToggle={() => onUpdateSettings({ companionReminders: !settings.companionReminders })} 
                            />
                         </div>
                    </section>

                    {/* Personalization */}
                    <section className="space-y-3">
                        <h3 className="text-sm font-semibold text-cyan-400 uppercase tracking-wider">{t('personalization', settings.language)}</h3>
                         <div>
                             <label className="block text-sm font-medium text-gray-400 mb-1">{t('setHomeStation', settings.language)}</label>
                             <select 
                                value={settings.homeStation || ''}
                                onChange={(e) => onUpdateSettings({ homeStation: e.target.value })}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"
                             >
                                <option value="">{t('select', settings.language)}</option>
                                {allStations.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                             </select>
                         </div>
                         <div>
                             <label className="block text-sm font-medium text-gray-400 mb-1">{t('setWorkStation', settings.language)}</label>
                             <select 
                                value={settings.workStation || ''}
                                onChange={(e) => onUpdateSettings({ workStation: e.target.value })}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"
                             >
                                <option value="">{t('select', settings.language)}</option>
                                {allStations.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                             </select>
                         </div>
                    </section>
                     
                     {/* Ticker Settings */}
                    <section className="space-y-3">
                        <h3 className="text-sm font-semibold text-cyan-400 uppercase tracking-wider">{t('tickerSettings', settings.language)}</h3>
                        <p className="text-xs text-gray-500 mb-2">{t('configureTicker', settings.language)}</p>
                        <div className="space-y-2">
                            <SettingsToggle 
                                label={t('showWeather', settings.language)} 
                                isEnabled={settings.tickerSettings.showWeather} 
                                onToggle={() => onUpdateSettings({ tickerSettings: { ...settings.tickerSettings, showWeather: !settings.tickerSettings.showWeather } })} 
                            />
                            <SettingsToggle 
                                label={t('showRemainingStations', settings.language)} 
                                isEnabled={settings.tickerSettings.showRemainingStations} 
                                onToggle={() => onUpdateSettings({ tickerSettings: { ...settings.tickerSettings, showRemainingStations: !settings.tickerSettings.showRemainingStations } })} 
                            />
                             <SettingsToggle 
                                label={t('showPassengerCount', settings.language)} 
                                isEnabled={settings.tickerSettings.showPassengerCount} 
                                onToggle={() => onUpdateSettings({ tickerSettings: { ...settings.tickerSettings, showPassengerCount: !settings.tickerSettings.showPassengerCount } })} 
                            />
                            <SettingsToggle 
                                label={t('showWaitingCount', settings.language)} 
                                isEnabled={settings.tickerSettings.showWaitingCount} 
                                onToggle={() => onUpdateSettings({ tickerSettings: { ...settings.tickerSettings, showWaitingCount: !settings.tickerSettings.showWaitingCount } })} 
                            />
                             <SettingsToggle 
                                label={t('showCrowding', settings.language)} 
                                isEnabled={settings.tickerSettings.showCrowding} 
                                onToggle={() => onUpdateSettings({ tickerSettings: { ...settings.tickerSettings, showCrowding: !settings.tickerSettings.showCrowding } })} 
                            />
                        </div>
                    </section>

                </div>
            </div>
        </div>
    );
};

export default SettingsModal;

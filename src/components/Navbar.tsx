import React from 'react';
import { APP_INFO } from '../data/brandData';
import { UnitroPinkULogo } from './UnitroPinkULogo';
import { Sparkles, Layers, Image as ImageIcon, Palette, Type, Layout, Smartphone, Download, ShieldCheck, Lock, Compass, Home, Settings as SettingsIcon } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenExportModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenExportModal,
}) => {
  const navItems = [
    { id: 'settings', label: 'Settings & Profile', icon: SettingsIcon },
    { id: 'homedashboard', label: 'Home Dashboard', icon: Home },
    { id: 'foundation', label: 'App Foundation', icon: Compass },
    { id: 'googleauth', label: 'Google Auth', icon: Lock },
    { id: 'onboarding', label: 'Onboarding Flow', icon: Sparkles },
    { id: 'icons', label: 'App Icons (6 Concepts)', icon: ImageIcon },
    { id: 'splash', label: 'Splash Screens (Light & Dark)', icon: Layers },
    { id: 'colors', label: 'M3 Color Palette', icon: Palette },
    { id: 'typography', label: 'Typography Scale', icon: Type },
    { id: 'styleguide', label: 'UI Style Guide', icon: Layout },
    { id: 'mockup', label: 'Live Android App Showcase', icon: Smartphone },
    { id: 'principles', label: 'Design Principles', icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 text-white transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand Identity */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('onboarding')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-700 via-purple-900 to-pink-600 p-0.5 shadow-lg shadow-pink-900/40">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center border border-pink-500/30 p-1">
                <UnitroPinkULogo className="w-6 h-6" />
              </div>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xl tracking-wider text-white">
                  {APP_INFO.name}
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/40">
                  ALL-IN-ONE UTILITIES
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                {APP_INFO.primaryTagline} <span className="text-pink-400 font-medium">({APP_INFO.secondaryTagline})</span>
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center space-x-3">
            <button
              onClick={onOpenExportModal}
              className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-500 hover:from-blue-500 hover:to-amber-400 text-white font-medium text-xs shadow-md hover:shadow-lg transition-all active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span className="hidden md:inline">Export Code Handoff</span>
              <span className="md:hidden">Export</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 overflow-x-auto py-2 no-scrollbar border-t border-slate-800/50">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-blue-600/30 text-amber-300 border border-blue-500/50 shadow-sm shadow-blue-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};

import React from 'react';
import { motion } from 'framer-motion';
import { Settings, ShieldCheck, Zap, BarChart3, Database } from 'lucide-react';
import { cn } from '../lib/utils'; // Note: might need to check if lib/utils exists

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return (
        <div className="flex h-screen bg-slate-900 text-slate-100 font-sans overflow-hidden">
            {/* Sidebar */}
            <aside className="w-16 border-r border-slate-800 flex flex-col items-center py-6 gap-8 bg-slate-950">
                <div className="w-10 h-10 bg-[#0055A4] rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <ShieldCheck className="text-white" size={24} />
                </div>
                
                <nav className="flex flex-col gap-6">
                    <NavItem icon={<Zap size={20} />} active />
                    <NavItem icon={<BarChart3 size={20} />} />
                    <NavItem icon={<Database size={20} />} />
                </nav>

                <div className="mt-auto">
                    <NavItem icon={<Settings size={20} />} />
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 relative flex flex-col overflow-hidden">
                {/* Background Glow */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/5 blur-[120px] pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-purple-600/5 blur-[100px] pointer-events-none" />
                
                {children}
            </main>
        </div>
    );
};

const NavItem = ({ icon, active = false }: { icon: React.ReactNode; active?: boolean }) => (
    <button className={cn(
        "w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-200 hover:bg-slate-800",
        active ? "text-[#0055A4] bg-slate-800/50" : "text-slate-500 hover:text-slate-300"
    )}>
        {icon}
    </button>
);

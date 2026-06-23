import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Zap, Construction, Activity, ArrowRight } from 'lucide-react';
import { Header } from './Header';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

  const tools = [
    {
      id: 'broadband',
      title: 'Broadband Studio',
      description: 'Wideband polarization simulation and optimization tool for multi-plate rotators.',
      icon: <Activity className="text-teal" size={32} />,
      path: '/broadband',
      color: 'from-teal/20 to-blue-500/10'
    },
    {
      id: 'attenuator',
      title: 'Attenuator Studio',
      description: 'Precision THz attenuator control, calibration, and inverse problem solver.',
      icon: <Zap className="text-amber-500" size={32} />,
      path: '/attenuator',
      color: 'from-amber-500/20 to-orange-500/10'
    },
    {
      id: 'constructor',
      title: 'Constructor',
      description: 'Hardware setup builder and specification designer for industrial optical systems.',
      icon: <Construction className="text-blue-500" size={32} />,
      path: '/constructor',
      color: 'from-blue-500/20 to-indigo-500/10'
    }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-dusty-900 dark:bg-midnight-900 transition-colors duration-300">
      <Header />
      
      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-6xl mx-auto w-full">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12 sm:mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal/10 border border-teal/20 text-teal text-xs font-bold uppercase tracking-widest mb-4">
            Industrial Polarization Suite
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-dusty-100 dark:text-white mb-6 tracking-tight">
            Precision <span className="text-teal">THz Optics</span> Control
          </h1>
          <p className="text-lg text-dusty-400 dark:text-midnight-400 max-w-2xl mx-auto leading-relaxed">
            A comprehensive suite of high-precision tools for simulation, control, and characterization of TYDEX polarization components.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {tools.map((tool, index) => (
            <motion.div
              key={tool.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * (index + 1) }}
              onClick={() => navigate(tool.path)}
              className="group cursor-pointer relative overflow-hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-700 dark:border-midnight-700 rounded-3xl p-8 hover:border-teal/50 transition-all duration-300 hover:shadow-2xl hover:shadow-teal/10 active:scale-[0.98]"
            >
              {/* Background Glow */}
              <div className={`absolute inset-0 bg-gradient-to-br ${tool.color} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
              
              <div className="relative z-10">
                <div className="bg-dusty-900/50 dark:bg-black/20 w-16 h-16 rounded-2xl flex items-center justify-center mb-8 border border-dusty-600 dark:border-midnight-600 group-hover:border-teal/30 group-hover:scale-110 transition-all duration-300">
                  {tool.icon}
                </div>
                
                <h2 className="text-2xl font-bold text-dusty-100 dark:text-white mb-4 group-hover:text-teal transition-colors">
                  {tool.title}
                </h2>
                
                <p className="text-dusty-400 dark:text-midnight-400 text-sm leading-relaxed mb-8 h-12 overflow-hidden">
                  {tool.description}
                </p>
                
                <div className="flex items-center gap-2 text-teal font-bold text-sm tracking-tight group-hover:gap-4 transition-all">
                  Launch Tool <ArrowRight size={18} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-16 text-center"
        >
          <p className="text-xs text-dusty-500 dark:text-midnight-500 font-medium uppercase tracking-widest">
            Developed for TYDEX Optics &bull; 2026 Edition
          </p>
        </motion.div>
      </main>
    </div>
  );
};

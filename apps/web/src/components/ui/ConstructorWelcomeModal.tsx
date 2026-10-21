import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShieldCheck, Package, Lock, Star, Hash, ChevronDown, Mail, Key } from 'lucide-react';
import { AppButton } from './AppButton';
import { AppInput } from './AppInput';
import { cn } from '../../lib/utils';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLicenseRequest: (data: { email: string; reason: string }) => void;
}

export const WelcomeModal = ({ isOpen, onClose, onLicenseRequest }: WelcomeModalProps) => {
  const [step, setStep] = React.useState(1);
  const [email] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);

  const programs = [
    {
      id: 'attenuator',
      name: 'Attenuator',
      desc: 'Calculation of beam intensity reduction and polarization state control.',
      icon: <Star className="text-amber-500" size={18} />,
    },
    {
      id: 'spectroscopy',
      name: 'Spectroscopy',
      desc: 'Processing of FTIR/TDS data, material characterization and modeling.',
      icon: <Hash className="text-blue-500" size={18} />,
    },
    {
      id: 'polarization',
      name: 'Polarization',
      desc: 'Full Stokes and Jones calculus for complex optical systems.',
      icon: <Package className="text-purple-500" size={18} />,
    },
  ];

  const handleRequest = async () => {
    setIsLoading(true);
    // Simulate API call
    await new Promise((r) => setTimeout(r, 1500));
    onLicenseRequest({ email, reason });
    setStep(4); // Success screen
    setIsLoading(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-midnight-950/70 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-surface-panel dark:bg-midnight-800 rounded-xl shadow-2xl overflow-hidden flex flex-col md:flex-row border border-surface-border dark:border-midnight-700"
          >
            {/* Sidebar / Visual */}
            <div className="w-full md:w-1/3 bg-[#005D82] dark:bg-[#003245] p-8 text-white flex flex-col justify-between relative overflow-hidden">
              <div className="relative z-10">
                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center mb-6 backdrop-blur-md">
                  <ShieldCheck size={28} />
                </div>
                <h2 className="text-2xl font-bold font-sans">Tydex Products</h2>
                <p className="text-teal-surface text-sm mt-2 font-medium">
                  Research & Engineering Toolkits
                </p>
              </div>

              <div className="relative z-10 mt-8 space-y-4">
                <div
                  className={cn('transition-opacity', step === 1 ? 'opacity-100' : 'opacity-40')}
                >
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-200 mb-1">
                    01. Overview
                  </p>
                  <p className="text-[10px] text-teal-100 uppercase">Unified Diagnostic Platform</p>
                </div>
                <div
                  className={cn('transition-opacity', step === 2 ? 'opacity-100' : 'opacity-40')}
                >
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-200 mb-1">
                    02. Software Tools
                  </p>
                  <p className="text-[10px] text-teal-100 uppercase">Precision Algorithms</p>
                </div>
                <div
                  className={cn('transition-opacity', step === 3 ? 'opacity-100' : 'opacity-40')}
                >
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-200 mb-1">
                    03. License Center
                  </p>
                  <p className="text-[10px] text-teal-100 uppercase">Activation & Support</p>
                </div>
              </div>

              {/* Decorative elements */}
              <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-teal-400/20 rounded-full blur-3xl" />
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-teal-600/30 rounded-full blur-3xl" />
            </div>

            {/* Main Content */}
            <div className="flex-1 p-8 relative">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100 transition-colors"
              >
                <X size={20} />
              </button>

              <div className="h-full flex flex-col">
                <AnimatePresence mode="wait">
                  {step === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-6"
                    >
                      <div>
                        <h3 className="text-xl font-bold text-dusty-100 dark:text-midnight-100 font-sans">
                          Welcome to the Toolkit
                        </h3>
                        <p className="text-sm text-dusty-400 dark:text-midnight-400 mt-2 leading-relaxed">
                          This application is a collection of professional sub-programs designed for
                          hardware users and researchers in the fields of THz optics, spectroscopy,
                          and polarization analysis.
                        </p>
                      </div>

                      <div className="bg-surface-elevated dark:bg-midnight-700/60 border border-surface-border dark:border-midnight-600 rounded-lg p-4">
                        <div className="flex gap-3 items-start">
                          <div className="p-2 bg-teal-light dark:bg-teal-dark rounded text-teal">
                            <Lock size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-dusty-100 dark:text-midnight-100 uppercase">
                              Demo vs Full Access
                            </p>
                            <p className="text-[11px] text-dusty-400 dark:text-midnight-400 mt-1">
                              By default, the application runs in **Demo Mode**. You can browse all
                              features, but data ranges and export capabilities are limited.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 flex justify-end">
                        <AppButton
                          onClick={() => setStep(2)}
                          rightIcon={<ChevronDown className="rotate-[-90deg] h-4 w-4" />}
                        >
                          Explore Tools
                        </AppButton>
                      </div>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <h3 className="text-lg font-bold text-dusty-100 dark:text-midnight-100 flex items-center gap-2">
                        <Package className="text-teal" size={20} />
                        Available Modules
                      </h3>

                      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        {programs.map((p) => (
                          <div
                            key={p.id}
                            className="p-3 border border-surface-border dark:border-midnight-700 hover:border-teal hover:shadow-sm rounded-lg transition-all group bg-surface-panel dark:bg-midnight-800"
                          >
                            <div className="flex gap-3 items-center">
                              <div className="w-10 h-10 bg-surface-elevated dark:bg-midnight-700 rounded flex items-center justify-center group-hover:bg-teal-light dark:group-hover:bg-teal-dark transition-colors">
                                {p.icon}
                              </div>
                              <div className="flex-1">
                                <p className="text-xs font-bold text-dusty-100 dark:text-midnight-100">
                                  {p.name}
                                </p>
                                <p className="text-[10px] text-dusty-400 dark:text-midnight-400 leading-tight">
                                  {p.desc}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-4 flex justify-between items-center">
                        <AppButton variant="ghost" onClick={() => setStep(1)}>
                          Back
                        </AppButton>
                        <AppButton variant="primary" onClick={() => setStep(3)}>
                          Get Full Access
                        </AppButton>
                      </div>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div
                      key="step3"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <h3 className="text-lg font-bold text-dusty-100 dark:text-midnight-100 flex items-center gap-2">
                        <Key className="text-amber-500" size={20} />
                        Request Trial Key
                      </h3>
                      <p className="text-[11px] text-dusty-400 dark:text-midnight-400">
                        Enter your valid professional email to receive a temporary license key. Our
                        team will verify your request.
                      </p>

                      <div className="space-y-3">
                        <AppInput
                          label="Your Business Email"
                          placeholder="e.g. name@university.com"
                          value={0} // Mock value for type compatibility in this first draft
                          onChange={() => {}}
                          type="email"
                        />
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-wider">
                            Usage Intent
                          </label>
                          <textarea
                            className="w-full bg-surface-panel dark:bg-midnight-700 border border-surface-border dark:border-midnight-600 rounded-md p-2 text-sm text-dusty-100 dark:text-midnight-100 focus:outline-none focus:ring-2 focus:ring-teal min-h-[80px]"
                            placeholder="Tell us a bit about your research..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="pt-4 flex justify-between items-center">
                        <AppButton variant="ghost" onClick={() => setStep(2)}>
                          Explore Demo
                        </AppButton>
                        <AppButton
                          variant="primary"
                          isLoading={isLoading}
                          onClick={handleRequest}
                          disabled={!reason || isLoading}
                        >
                          Request Key
                        </AppButton>
                      </div>
                    </motion.div>
                  )}

                  {step === 4 && (
                    <motion.div
                      key="step4"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-8 space-y-4"
                    >
                      <div className="w-16 h-16 bg-green-100 dark:bg-green-950/40 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto">
                        <Mail size={32} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-dusty-100 dark:text-midnight-100">
                          Request Sent!
                        </h3>
                        <p className="text-sm text-dusty-400 dark:text-midnight-400 mt-2">
                          Please check your inbox at **{email}**. A confirmation email is on its
                          way.
                        </p>
                      </div>
                      <div className="pt-4">
                        <AppButton variant="primary" onClick={onClose}>
                          Finish & Continue in Demo
                        </AppButton>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

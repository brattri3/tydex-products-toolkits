import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShieldCheck, Mail, Building, Hash, FileText, Check, Copy } from 'lucide-react';
import { AppButton } from '../ui/AppButton';

interface RequestAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RequestAccessModal: React.FC<RequestAccessModalProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const [serialNumber, setSerialNumber] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText('sales@tydex.ru');
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-xl bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full text-dusty-400 dark:text-midnight-400 hover:bg-dusty-700 dark:hover:bg-midnight-700 hover:text-dusty-100 dark:hover:text-white transition-colors"
          >
            <X size={20} />
          </button>

          {/* Header */}
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-2xl bg-teal/10 border border-teal/20 text-teal">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-dusty-100 dark:text-white">
                {t('modal_request_title', 'Request TYDEX Industrial License')}
              </h3>
              <p className="text-xs text-dusty-400 dark:text-midnight-400">
                {t(
                  'modal_request_desc',
                  'To connect physical TYDEX hardware, upload device calibration datasets, and unlock full global solvers, submit this request or contact our sales team.'
                )}
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="my-6 p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <Check className="mx-auto text-emerald-500 mb-2" size={36} />
              <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                {t('modal_request_success', 'Thank you! Your request draft has been prepared.')}
              </h4>
              <p className="text-xs text-dusty-400 dark:text-midnight-300 mb-4">
                {t('home_full_cta_contact', 'Contact Optics Division: sales@tydex.ru')}
              </p>
              <AppButton variant="primary" onClick={onClose} className="mx-auto">
                OK
              </AppButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 my-6">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-dusty-300 dark:text-midnight-200 mb-1.5">
                  <Hash size={14} className="text-teal" />
                  {t('modal_request_sn_lbl', 'TYDEX Device Serial Number (if applicable)')}
                </label>
                <input
                  type="text"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="e.g. TGC-W10-001, TGC-DEMO-01"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-dusty-900 dark:bg-midnight-900 border border-dusty-600 dark:border-midnight-700 text-dusty-100 dark:text-white placeholder-dusty-500 dark:placeholder-midnight-500 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-dusty-300 dark:text-midnight-200 mb-1.5">
                  <Building size={14} className="text-teal" />
                  {t('modal_request_org_lbl', 'Organization / Research Laboratory')} *
                </label>
                <input
                  type="text"
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. Institute of Applied Physics, Photonics Lab"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-dusty-900 dark:bg-midnight-900 border border-dusty-600 dark:border-midnight-700 text-dusty-100 dark:text-white placeholder-dusty-500 dark:placeholder-midnight-500 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-dusty-300 dark:text-midnight-200 mb-1.5">
                  <Mail size={14} className="text-teal" />
                  {t('modal_request_email_lbl', "Engineer's Work E-mail")} *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="engineer@laboratory.org"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-dusty-900 dark:bg-midnight-900 border border-dusty-600 dark:border-midnight-700 text-dusty-100 dark:text-white placeholder-dusty-500 dark:placeholder-midnight-500 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-dusty-300 dark:text-midnight-200 mb-1.5">
                  <FileText size={14} className="text-teal" />
                  {t('modal_request_notes_lbl', 'Required Modules & Optical Application')}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Custom waveplates, TDS spectrometer integration, full Monte Carlo analysis..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-dusty-900 dark:bg-midnight-900 border border-dusty-600 dark:border-midnight-700 text-dusty-100 dark:text-white placeholder-dusty-500 dark:placeholder-midnight-500 text-sm focus:outline-none focus:ring-2 focus:ring-teal resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <AppButton
                  type="submit"
                  variant="primary"
                  className="flex-1 shadow-lg shadow-teal/20"
                >
                  {t('modal_request_submit_btn', 'Submit License Request')}
                </AppButton>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dusty-600 dark:border-midnight-600 bg-dusty-700 dark:bg-midnight-700 text-xs font-semibold text-dusty-200 dark:text-midnight-200 hover:border-teal/50 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check size={14} className="text-emerald-500" />
                      <span>{t('modal_request_copied', 'Copied to clipboard!')}</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>sales@tydex.ru</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

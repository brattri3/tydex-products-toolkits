import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LogEntry } from '../types';
import {
  Terminal,
  CheckCircle2,
  AlertCircle,
  Info,
  Download,
  Database,
  RefreshCw,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LogMetadataView } from './LogMetadataView';

interface LogPanelProps {
  logs: LogEntry[];
  status: string;
  onAction?: (action: 'export' | 'load_vars', log: LogEntry) => void;
}

export function LogPanel({ logs, status, onAction }: LogPanelProps) {
  const { t, i18n } = useTranslation();
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const getIcon = (level: string) => {
    switch (level) {
      case 'success':
        return <CheckCircle2 size={14} className="text-emerald-500" />;
      case 'warning':
        return <AlertCircle size={14} className="text-amber-500" />;
      case 'error':
        return <AlertCircle size={14} className="text-red-500" />;
      default:
        return <Info size={14} className="text-teal" />;
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedLogId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-xl overflow-hidden flex flex-col h-[calc(100dvh-40px)] md:h-[300px] shadow-sm transition-colors duration-300">
      <div className="bg-dusty-900/50 dark:bg-midnight-900/50 border-b border-dusty-600 dark:border-midnight-600 px-3 py-1.5 flex items-center justify-between transition-colors duration-300">
        <div className="flex items-center gap-2">
          <Terminal size={14} className="text-dusty-400 dark:text-midnight-400" />
          <span className="font-semibold text-xs text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
            {t('lbl_logs')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tighter">
            {t('lbl_status')}:{' '}
            <span className="text-dusty-100 dark:text-midnight-100">{t(status)}</span>
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 font-mono text-[11px] leading-tight bg-dusty-900/30 dark:bg-midnight-900/30 text-dusty-400 dark:text-midnight-400 transition-colors duration-300">
        <AnimatePresence initial={false}>
          {logs.length === 0 ? (
            <div className="text-dusty-500 dark:text-midnight-500 italic flex items-center gap-2 opacity-70">
              <span className="text-teal">[{new Date().toLocaleTimeString()}]</span>
              <span>{t('log_waiting')}</span>
            </div>
          ) : (
            logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col mb-1.5 last:mb-0 group border-b border-dusty-600/50 dark:border-midnight-600/50 pb-1.5"
              >
                <div className="flex gap-2">
                  <span className="text-dusty-500 dark:text-midnight-500 flex-shrink-0">
                    [{log.timestamp}]
                  </span>
                  <span className="flex-shrink-0 mt-0.5">{getIcon(log.level)}</span>
                  <div className="flex-1 min-w-0">
                    <span
                      className={`break-words whitespace-pre-wrap ${
                        log.level === 'error'
                          ? 'text-red-500 font-medium'
                          : log.level === 'warning'
                            ? 'text-amber-600 dark:text-amber-500'
                            : log.level === 'success'
                              ? 'text-emerald-600 dark:text-emerald-500'
                              : 'text-dusty-100 dark:text-midnight-100'
                      }`}
                    >
                      {log.count && log.count > 1 && (
                        <span className="inline-block bg-dusty-600 dark:bg-midnight-700 text-dusty-100 dark:text-midnight-300 px-1.5 py-0.5 rounded text-[9px] mr-1">
                          x{log.count}
                        </span>
                      )}
                      {(() => {
                        if (log.key) {
                          let params = log.params;
                          if (log.key === 'log_material_loaded' && params) {
                            const locName =
                              i18n.language === 'ru' ? params.name_ru : params.name_en;
                            const finalName = locName ? locName : params.file_name;
                            params = { ...params, name: finalName };
                          }
                          return t(log.key, params);
                        }
                        return log.message;
                      })()}
                    </span>
                  </div>
                </div>

                {/* Actions Row */}
                {(log.resultSnapshot || log.stateSnapshot) && (
                  <div className="mt-1 ml-14 flex flex-wrap gap-2">
                    {log.resultSnapshot && (
                      <button
                        onClick={() => onAction && onAction('export', log)}
                        className="flex items-center gap-1.5 px-2 py-1 bg-dusty-800 dark:bg-midnight-800 hover:bg-dusty-900 dark:hover:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded cursor-pointer text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-white transition-colors"
                      >
                        <Download size={12} />
                        <span>{t('btn_export_csv')}</span>
                      </button>
                    )}
                    {(log.stateSnapshot || log.resultSnapshot?.angles) && (
                      <button
                        onClick={() => toggleExpand(log.id)}
                        className={`flex items-center gap-1.5 px-2 py-1 border border-dusty-600 dark:border-midnight-600 rounded cursor-pointer transition-colors ${
                          expandedLogId === log.id
                            ? 'bg-teal/20 text-teal dark:bg-teal/10 border-teal/50'
                            : 'bg-dusty-800 dark:bg-midnight-800 hover:bg-dusty-900 dark:hover:bg-midnight-700 text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-white'
                        }`}
                      >
                        <Database size={12} />
                        <span>{t('btn_metadata')}</span>
                        {expandedLogId === log.id ? (
                          <ChevronDown size={12} />
                        ) : (
                          <ChevronRight size={12} />
                        )}
                      </button>
                    )}
                    {log.stateSnapshot && (
                      <button
                        onClick={() => onAction && onAction('load_vars', log)}
                        className="flex items-center gap-1.5 px-2 py-1 bg-dusty-800 dark:bg-midnight-800 hover:bg-dusty-900 dark:hover:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded cursor-pointer text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-white transition-colors"
                      >
                        <RefreshCw size={12} />
                        <span>{t('btn_load_vars')}</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Expanded Metadata Block */}
                {expandedLogId === log.id && (log.stateSnapshot || log.resultSnapshot?.angles) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-2 ml-14 p-3 bg-dusty-900 dark:bg-midnight-900 border border-dusty-700 dark:border-midnight-700 rounded text-[11px] overflow-hidden"
                  >
                    <LogMetadataView log={log} />
                  </motion.div>
                )}
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

import React, { useState } from 'react';

interface TooltipProps {
  text: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ text, children }) => {
  const [show, setShow] = useState(false);

  return (
    <div className="relative flex items-center group">
      <div 
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        className="flex items-center"
      >
        {children}
      </div>
      {show && (
        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-[200] max-w-[200px] w-max">
          <div className="bg-dusty-900 border border-dusty-600 dark:bg-midnight-900 dark:border-midnight-600 text-dusty-100 dark:text-midnight-100 text-[10px] py-1.5 px-2.5 rounded shadow-xl leading-snug">
            {text}
          </div>
          <div className="w-2 h-2 bg-dusty-900 border-r border-b border-dusty-600 dark:bg-midnight-900 dark:border-midnight-600 rotate-45 absolute -bottom-1 left-1/2 -translate-x-1/2"></div>
        </div>
      )}
    </div>
  );
};

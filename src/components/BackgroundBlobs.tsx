import React from 'react';

export const BackgroundBlobs: React.FC = () => {
  return (
    <div id="mesh-background-blobs" className="absolute inset-0 pointer-events-none overflow-hidden z-0">
      {/* Dark theme blobs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/25 dark:bg-indigo-600/30 rounded-full blur-[80px] dark:blur-[100px]"></div>
      <div className="absolute top-1/2 -right-48 w-[500px] h-[500px] bg-purple-600/15 dark:bg-purple-600/20 rounded-full blur-[100px] dark:blur-[120px]"></div>
      <div className="absolute -bottom-24 left-1/3 w-80 h-80 bg-blue-500/15 dark:bg-blue-500/20 rounded-full blur-[80px] dark:blur-[100px]"></div>
    </div>
  );
};
export default BackgroundBlobs;

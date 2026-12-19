import React from 'react';

interface UseAppProps {
  className?: string;
  label?: string;
  beforeClick?: () => void;
}

export default function UseApp({ className = '', label = 'Use App', beforeClick }: UseAppProps) {
  const handleClick = (e: React.MouseEvent) => {
    if (beforeClick) {
      beforeClick();
    }
  };

  return (
    <a
      href="/use"
      target="_blank"
      className={`bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded transition-colors ${className}`}
      onClick={handleClick}
    >
      {label}
    </a>
  );
}


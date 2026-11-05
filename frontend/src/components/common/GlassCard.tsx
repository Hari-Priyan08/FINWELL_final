import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: 'emerald' | 'blue' | 'violet' | 'amber' | 'none';
  interactiveTilt?: boolean;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  glowColor = 'none',
  interactiveTilt = true,
  onClick,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactiveTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    // Keep tilt subtle (max 4 degrees)
    setRotateX(-(y / rect.height) * 6);
    setRotateY((x / rect.width) * 6);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  const glowStyles = {
    emerald: 'hover:border-emerald-500/50 hover:shadow-glow-emerald',
    blue: 'hover:border-sky-500/50 hover:shadow-glow-blue',
    violet: 'hover:border-violet-500/50 hover:shadow-glow-violet',
    amber: 'hover:border-amber-500/50',
    none: 'hover:border-slate-600/50',
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        transformStyle: 'preserve-3d',
        transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
        transition: 'transform 0.15s ease-out, border-color 0.25s ease, box-shadow 0.25s ease',
      }}
      className={`relative rounded-2xl bg-gradient-to-br from-surface-elevated/90 to-surface/80 backdrop-blur-md border border-border-subtle p-6 transition-all duration-300 ${glowStyles[glowColor]} ${className}`}
    >
      {/* Subtle top glare reflection */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none rounded-t-2xl" />
      {children}
    </motion.div>
  );
};


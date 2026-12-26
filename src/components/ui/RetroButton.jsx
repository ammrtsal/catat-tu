import { motion } from 'motion/react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#D8C28A] text-[#0F2A24] border-[#081814] hover:bg-[#E4D09E]',
  secondary:
    'bg-[#173B32] text-[#F2EEE3] border-[#8FA39B] hover:border-[#D8C28A] hover:text-[#D8C28A]',
  income:
    'bg-[#6EE7B7] text-[#0F2A24] border-[#081814] hover:brightness-105',
  expense:
    'bg-[#F28B82] text-[#0F2A24] border-[#081814] hover:brightness-105',
  ghost:
    'bg-[#0F2A24] text-[#8FA39B] border-[#8FA39B]/60 hover:text-[#F2EEE3] hover:border-[#8FA39B]',
};

export function RetroButton({
  children,
  variant = 'primary',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...props
}) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileTap={disabled ? undefined : { x: 2, y: 2 }}
      transition={{ duration: 0.08 }}
      className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold uppercase tracking-wide border-[1.5px] rounded-[2px] retro-shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

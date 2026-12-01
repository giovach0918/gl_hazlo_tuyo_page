import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Button Component
 * Botón atómico reutilizable y accesible con soporte de variantes de marca.
 *
 * @param {Object} props
 * @param {'primary'|'secondary'|'outline'|'ghost'} [props.variant='primary']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {string} [props.type='button']
 * @param {string} [props.className]
 * @param {React.ReactNode} props.children
 */
export const Button = ({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...rest
}) => {
  const variantClasses = {
    primary:
      'bg-marca-primario hover:bg-indigo-600 text-white shadow-md hover:shadow-lg focus:ring-marca-primario',
    secondary:
      'bg-marca-primario/10 text-marca-primario hover:bg-marca-primario hover:text-white focus:ring-marca-primario',
    outline:
      'bg-white border border-marca-gris/20 text-marca-negro hover:border-marca-primario hover:text-marca-primario focus:ring-marca-primario',
    ghost:
      'bg-transparent text-marca-gris hover:bg-marca-negro/5 hover:text-marca-negro focus:ring-marca-primario',
  };

  const sizeClasses = {
    sm: 'px-4 py-2 text-xs min-h-[40px]',
    md: 'px-6 py-3 text-sm min-h-[48px] min-w-[48px]',
    lg: 'px-8 py-4 text-base min-h-[48px] min-w-[48px]',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-bold rounded-xl transition-all duration-200',
        'focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-[0.98]',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none',
        variantClasses[variant] || variantClasses.primary,
        sizeClasses[size] || sizeClasses.md,
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
};

export default Button;

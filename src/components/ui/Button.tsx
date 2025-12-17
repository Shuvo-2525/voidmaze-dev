import React from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'outline' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
}

export function Button({
    className,
    variant = 'primary',
    size = 'md',
    ...props
}: ButtonProps) {
    const baseStyles = 'inline-flex items-center justify-center font-bold tracking-wider transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none uppercase border-2';

    const variants = {
        primary: 'bg-white text-black border-white hover:bg-black hover:text-white',
        outline: 'bg-transparent text-white border-white hover:bg-white hover:text-black',
        ghost: 'bg-transparent text-zinc-400 border-transparent hover:text-white',
    };

    const sizes = {
        sm: 'h-8 px-4 text-xs',
        md: 'h-10 px-6 text-sm',
        lg: 'h-14 px-8 text-lg',
    };

    return (
        <button
            className={cn(baseStyles, variants[variant], sizes[size], className)}
            {...props}
        />
    );
}

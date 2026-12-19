import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: 'info' | 'success' | 'warning' | 'danger';
}

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
    ({ className, variant = 'info', children, ...props }, ref) => {
        return (
            <div
                ref={ref}
                role="alert"
                className={cn(
                    'relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground',
                    {
                        'bg-blue-50 text-blue-900 border-blue-200': variant === 'info',
                        'bg-green-50 text-green-900 border-green-200': variant === 'success',
                        'bg-yellow-50 text-yellow-900 border-yellow-200':
                            variant === 'warning',
                        'bg-red-50 text-red-900 border-red-200': variant === 'danger',
                    },
                    className
                )}
                {...props}
            >
                {children}
            </div>
        );
    }
);

Alert.displayName = 'Alert';

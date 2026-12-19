import React from 'react';
import { useAppStore } from '../../../store/useAppStore';

// Simple Alert component since we removed react-bootstrap
const Alert: React.FC<{ variant: 'danger' | 'warning' | 'success' | 'info'; children: React.ReactNode }> = ({ variant, children }) => {
    const bgColors = {
        danger: 'bg-red-100 text-red-800 border-red-200',
        warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
        success: 'bg-green-100 text-green-800 border-green-200',
        info: 'bg-blue-100 text-blue-800 border-blue-200'
    };

    return (
        <div className={`p-4 mb-4 rounded-md border ${bgColors[variant]}`}>
            {children}
        </div>
    );
};

export const Alerts = () => {
    const alerts = useAppStore(state => state.alerts);

    // alerts object in store: errors: [], warnings: [], success: [], infos: [] (all strings)

    const hasAlerts = Object.values(alerts).some(arr => arr.length > 0);

    if (!hasAlerts) return null;

    return (
        <div className="fixed top-16 right-4 z-50 w-80 space-y-2">
            {alerts.errors.map((msg, i) => <Alert key={`err-${i}`} variant="danger">{msg}</Alert>)}
            {alerts.warnings.map((msg, i) => <Alert key={`warn-${i}`} variant="warning">{msg}</Alert>)}
            {alerts.success.map((msg, i) => <Alert key={`succ-${i}`} variant="success">{msg}</Alert>)}
            {alerts.infos.map((msg, i) => <Alert key={`info-${i}`} variant="info">{msg}</Alert>)}
        </div>
    );
};

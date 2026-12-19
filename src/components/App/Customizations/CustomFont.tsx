import React, { useState } from 'react';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { useAppStore } from '../../../store/useAppStore';
import detectFont from '../../../utilities/detect-font';
import Analytics from '../../../utilities/Analytics';

export const CustomFont = () => {
    const [customFont, setCustomFont] = useState('');
    const addCustomFont = useAppStore((state) => state.addCustomFont);

    function handleAddCustomFont(e: React.FormEvent) {
        e.preventDefault();
        if (!customFont.trim()) return;

        const hasFont = detectFont(customFont, document);

        if (!hasFont) {
            // You might want to replace confirm/alert with a toast
            alert(
                `Unable to find system font called '${customFont}'. Please check spelling and try again`
            );
            return false;
        }

        addCustomFont(customFont);
        setCustomFont('');
        Analytics.FireFeatureUsed('Custom Font');
    }

    return (
        <form className="flex gap-2" onSubmit={handleAddCustomFont}>
            <Input
                value={customFont}
                onChange={(e) => setCustomFont(e.target.value)}
                placeholder="Enter name of font to add"
            />
            <Button type="submit" variant="primary">
                Add
            </Button>
        </form>
    );
};

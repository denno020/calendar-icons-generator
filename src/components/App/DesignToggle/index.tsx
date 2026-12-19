import React from 'react';
import { Button } from '../../ui/Button';
import { useAppStore } from '../../../store/useAppStore';
import { useShallow } from 'zustand/react/shallow';

export const DesignToggle = () => {
    const { designStyle, toggleDesignStyle } = useAppStore(useShallow((state) => ({
        designStyle: state.designStyle,
        toggleDesignStyle: state.toggleDesignStyle
    })));

    return (
        <Button size="sm" onClick={() => toggleDesignStyle()} variant="secondary">
            {designStyle === 'dates' && <span>Switch to Months</span>}
            {designStyle === 'months' && <span>Switch to Dates</span>}
        </Button>
    );
};

export default DesignToggle;

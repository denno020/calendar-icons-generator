import React from 'react';
import { Panel } from '../Panel';
import { PanelControl } from '../PanelControl';
import { Slider } from '../../ui/Slider';
import { useAppStore } from '../../../store/useAppStore';
import { MdRoundedCorner } from 'react-icons/md';
import { useShallow } from 'zustand/react/shallow';

export const Background = () => {
    const {
        backgroundColor,
        setBackgroundColor,
        borderRadius,
        setBorderRadius
    } = useAppStore(useShallow((state) => ({
        backgroundColor: state.backgroundColor,
        setBackgroundColor: state.setBackgroundColor,
        borderRadius: state.borderRadius,
        setBorderRadius: state.setBorderRadius,
    })));

    return (
        <Panel
            id="background"
            title="Background"
            colour={backgroundColor}
            setColour={setBackgroundColor}
        >
            <PanelControl
                label={<MdRoundedCorner size="24px" className="text-gray-500" title="Border Radius" />}
            >
                <Slider
                    min={0}
                    max={50}
                    step={1}
                    value={borderRadius}
                    onChange={setBorderRadius}
                />
            </PanelControl>
        </Panel>
    );
};

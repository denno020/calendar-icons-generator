import React from 'react';
import { Panel } from '../Panel';
import { PanelControl } from '../PanelControl';
import { Slider } from '../../ui/Slider';
import { useAppStore } from '../../../store/useAppStore';
import { FaEquals } from 'react-icons/fa';
import { useShallow } from 'zustand/react/shallow';

export const Outline = () => {
    const {
        isOutlineActive,
        setIsOutlineActive,
        outlineColor,
        setOutlineColor,
        outlineWidth,
        setOutlineWidth
    } = useAppStore(useShallow((state) => ({
        isOutlineActive: state.isOutlineActive,
        setIsOutlineActive: state.setIsOutlineActive,
        outlineColor: state.outlineColor,
        setOutlineColor: state.setOutlineColor,
        outlineWidth: state.outlineWidth,
        setOutlineWidth: state.setOutlineWidth
    })));

    return (
        <Panel
            id="outline"
            title="Outline"
            toggle={isOutlineActive}
            setToggle={setIsOutlineActive}
            colour={outlineColor}
            setColour={setOutlineColor}
        >
            <PanelControl label={<FaEquals size="24px" className="text-gray-500" />} title="Outline Thickness">
                <Slider
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={outlineWidth}
                    onChange={setOutlineWidth}
                />
            </PanelControl>
        </Panel>
    );
};

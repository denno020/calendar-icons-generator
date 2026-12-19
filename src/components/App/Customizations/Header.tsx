import React, { useEffect } from 'react';
import { Panel } from '../Panel';
import { PanelControl } from '../PanelControl';
import { Slider } from '../../ui/Slider';
import { useAppStore } from '../../../store/useAppStore';
import { FaArrowsAltV } from 'react-icons/fa';
import { useShallow } from 'zustand/react/shallow';

export const HeaderCustomization = () => {
    const {
        isHeaderActive,
        setIsHeaderActive,
        headerColor,
        setHeaderColor,
        setHeaderHeightFactor,
        headerHeightPercentage,
        setHeaderHeightPercentage,
        handleChangeFactorValue
    } = useAppStore(useShallow((state) => ({
        isHeaderActive: state.isHeaderActive,
        setIsHeaderActive: state.setIsHeaderActive,
        headerColor: state.headerColor,
        setHeaderColor: state.setHeaderColor,
        setHeaderHeightFactor: state.setHeaderHeightFactor,
        headerHeightPercentage: state.headerHeightPercentage,
        setHeaderHeightPercentage: state.setHeaderHeightPercentage,
        handleChangeFactorValue: state.handleChangeFactorValue,
    })));

    useEffect(() => {
        handleChangeFactorValue(headerHeightPercentage, setHeaderHeightFactor);
    }, [headerHeightPercentage, handleChangeFactorValue, setHeaderHeightFactor]);

    return (
        <Panel
            id="header"
            title="Header"
            toggle={isHeaderActive}
            setToggle={setIsHeaderActive}
            colour={headerColor}
            setColour={setHeaderColor}
        >
            <PanelControl label={<FaArrowsAltV size="24px" className="text-gray-500" />}>
                <Slider
                    min={0}
                    max={100}
                    value={headerHeightPercentage}
                    onChange={setHeaderHeightPercentage}
                />
            </PanelControl>
        </Panel>
    );
};

import React, { useEffect } from 'react';
import { format } from 'date-fns';
import { useAppStore } from '../../../store/useAppStore';
import { Panel } from '../Panel';
import { PanelControl } from '../PanelControl';
import { RadioSelect } from '../RadioSelect';
import { Slider } from '../../ui/Slider';
import { Select } from '../../ui/Select';
import { FontSizeIcon } from '../FontSizeIcon';
import { FaFont } from 'react-icons/fa';
import { useIIFE } from '../../../hooks/useIIFE';
import { useShallow } from 'zustand/react/shallow';

export const HeaderLabel = () => {
    const {
        headerLabelFormat,
        setHeaderLabelFormat,
        setHeaderLabelFontSizeFactor,
        headerLabelFont,
        setHeaderLabelFont,
        isHeaderLabelActive,
        setIsHeaderLabelActive,
        headerLabelColor,
        setHeaderLabelColor,
        headerLabelFontSizePercentage,
        setHeaderLabelFontSizePercentage,
        customFonts, storedSystemFonts,
        handleChangeFactorValue,
        designStyle,
        headerLabelType,
        setHeaderLabelType
    } = useAppStore(useShallow((state) => ({
        headerLabelFormat: state.headerLabelFormat,
        setHeaderLabelFormat: state.setHeaderLabelFormat,
        setHeaderLabelFontSizeFactor: state.setHeaderLabelFontSizeFactor,
        headerLabelFont: state.headerLabelFont,
        setHeaderLabelFont: state.setHeaderLabelFont,
        isHeaderLabelActive: state.isHeaderLabelActive,
        setIsHeaderLabelActive: state.setIsHeaderLabelActive,
        headerLabelColor: state.headerLabelColor,
        setHeaderLabelColor: state.setHeaderLabelColor,
        headerLabelFontSizePercentage: state.headerLabelFontSizePercentage,
        setHeaderLabelFontSizePercentage: state.setHeaderLabelFontSizePercentage,
        customFonts: state.customFonts,
        storedSystemFonts: state.storedSystemFonts,
        handleChangeFactorValue: state.handleChangeFactorValue,
        designStyle: state.designStyle,
        headerLabelType: state.headerLabelType,
        setHeaderLabelType: state.setHeaderLabelType
    })));

    const availableFonts = [...customFonts, ...storedSystemFonts];
    const today = new Date();

    useEffect(() => {
        handleChangeFactorValue(
            headerLabelFontSizePercentage,
            setHeaderLabelFontSizeFactor
        );
    }, [headerLabelFontSizePercentage, handleChangeFactorValue, setHeaderLabelFontSizeFactor]);

    const fullDateFormat = useIIFE(() => {
        if (designStyle === 'months' || headerLabelType === 'months') {
            return 'MMMM';
        }
        return 'EEEE';
    });

    const midDateFormat = useIIFE(() => {
        if (designStyle === 'months' || headerLabelType === 'months') {
            return 'MMM';
        }
        return 'EEE';
    });

    const updateHeaderLabelType = (selectedOption: string) => {
        if (selectedOption === 'months' && headerLabelFormat === 'minimal') {
            setHeaderLabelFormat('full');
        }
        setHeaderLabelType(selectedOption);
    };

    return (
        <Panel
            id="day-of-week"
            title="Header Label"
            toggle={isHeaderLabelActive}
            setToggle={setIsHeaderLabelActive}
            colour={headerLabelColor}
            setColour={setHeaderLabelColor}
        >
            {designStyle === 'dates' && (
                <PanelControl>
                    <RadioSelect
                        onChange={updateHeaderLabelType}
                        name="header-label-type"
                        value={headerLabelType}
                        options={[
                            {
                                id: 'header-day-of-week',
                                label: 'Days',
                                value: 'days'
                            },
                            {
                                id: 'header-month-of-year',
                                label: 'Months',
                                value: 'months'
                            }
                        ]}
                    />
                </PanelControl>
            )}
            <PanelControl>
                <RadioSelect
                    onChange={setHeaderLabelFormat}
                    name="display-format"
                    value={headerLabelFormat}
                    options={[
                        {
                            id: 'full',
                            label: format(today, fullDateFormat),
                            value: 'full'
                        },
                        {
                            id: 'mid',
                            label: format(today, midDateFormat),
                            value: 'mid'
                        },
                        ...(designStyle === 'dates' && headerLabelType === 'days'
                            ? [
                                {
                                    id: 'minimal',
                                    label: format(today, 'cccccc'),
                                    value: 'minimal'
                                }
                            ]
                            : [])
                    ]}
                />
            </PanelControl>

            <PanelControl
                label={<FontSizeIcon />}
                title={
                    designStyle === 'dates'
                        ? 'Header Label Font Size'
                        : 'Month Name Font Size'
                }
            >
                <Slider
                    min={1}
                    max={100}
                    value={headerLabelFontSizePercentage}
                    onChange={setHeaderLabelFontSizePercentage}
                />
            </PanelControl>

            <PanelControl
                label={<FaFont size="24px" className="text-gray-500" />}
                title={
                    designStyle === 'dates'
                        ? 'Header Label Font Style'
                        : 'Month Name Font Style'
                }
            >
                <Select
                    value={headerLabelFont}
                    onChange={e => setHeaderLabelFont(e.target.value)}
                >
                    <option value="sans-serif">sans-serif</option>
                    <option value="serif">serif</option>
                    <option value="monospace">monospace</option>
                    <option value="---" disabled>---</option>
                    {availableFonts.map(font => (
                        <option key={font} value={font}>
                            {font}
                        </option>
                    ))}
                </Select>
            </PanelControl>
        </Panel>
    );
};

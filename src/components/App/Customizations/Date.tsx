import React, { useEffect } from 'react';
import { FontSizeIcon } from '../FontSizeIcon';
import { Panel } from '../Panel';
import { PanelControl } from '../PanelControl';
import { RadioSelect } from '../RadioSelect';
import { Select } from '../../ui/Select';
import { Slider } from '../../ui/Slider';
import { useAppStore } from '../../../store/useAppStore';
import { FaFont } from 'react-icons/fa';
import { useShallow } from 'zustand/react/shallow';

export const DateCustomization = () => {
    const {
        dateColor,
        setDateColor,
        setDateFontSizeFactor,
        dateFormat,
        setDateFormat,
        dateFont,
        setDateFont,
        dateFontSizePercentage,
        setDateFontSizePercentage,
        handleChangeFactorValue,
        customFonts, storedSystemFonts,
        designStyle
    } = useAppStore(useShallow((state) => ({
        dateColor: state.dateColor,
        setDateColor: state.setDateColor,
        setDateFontSizeFactor: state.setDateFontSizeFactor,
        dateFormat: state.dateFormat,
        setDateFormat: state.setDateFormat,
        dateFont: state.dateFont,
        setDateFont: state.setDateFont,
        dateFontSizePercentage: state.dateFontSizePercentage,
        setDateFontSizePercentage: state.setDateFontSizePercentage,
        handleChangeFactorValue: state.handleChangeFactorValue,
        customFonts: state.customFonts,
        storedSystemFonts: state.storedSystemFonts,
        designStyle: state.designStyle
    })));

    const availableFonts = [...customFonts, ...storedSystemFonts];

    useEffect(() => {
        handleChangeFactorValue(dateFontSizePercentage, setDateFontSizeFactor);
    }, [dateFontSizePercentage, handleChangeFactorValue, setDateFontSizeFactor]);

    return (
        <Panel
            id="date"
            title={designStyle === 'dates' ? 'Date' : 'Month No.'}
            colour={dateColor}
            setColour={setDateColor}
        >
            <PanelControl
                label={<FontSizeIcon />}
                title={
                    designStyle === 'dates' ? 'Date Font Size' : 'Month No. Font Size'
                }
            >
                <Slider
                    min={0}
                    max={100}
                    value={dateFontSizePercentage}
                    onChange={setDateFontSizePercentage}
                />
            </PanelControl>

            <PanelControl
                label={<FaFont size="24px" className="text-gray-500" />}
                title={
                    designStyle === 'dates' ? 'Date Font Style' : 'Month No. Font Style'
                }
            >
                <Select
                    value={dateFont}
                    onChange={e => setDateFont(e.target.value)}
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

            <PanelControl>
                <RadioSelect
                    onChange={setDateFormat}
                    name="display-leading-zero"
                    value={dateFormat}
                    options={[
                        {
                            id: 'with-leading-zero',
                            label: '01',
                            value: 'full'
                        },
                        {
                            id: 'without-leading-zero',
                            label: '1',
                            value: 'minimal'
                        },
                        {
                            id: 'with-ordinal',
                            label: '1st',
                            value: 'ordinal'
                        }
                    ]}
                />
            </PanelControl>
        </Panel>
    );
};

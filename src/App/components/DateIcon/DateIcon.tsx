import React, { useEffect, useRef } from 'react';
import CanvasPainter from '@/utilities/CanvasPainter';
import { useIconStore } from '@/hooks';

import classes from './DateIcon.module.css';

export const DATE_ICON_PADDING = 5; // pixel padding around the date icon component. Set in stylesheet, exported for JS use

const DateIcon = props => {
  const { year, month, day, size, onUpdate } = props;

  const canvasRef = useRef(null);
  const {
    isHeaderActive,
    headerColor,
    headerHeightFactor,
    headerLabel,
    headerLabelType,
    dateColor,
    dateFormat,
    dateFont,
    dateFontSizeFactor,
    backgroundColor,
    headerLabelFormat,
    headerLabelFont,
    isHeaderLabelActive,
    headerLabelColor,
    headerLabelFontSizeFactor,
    isOutlineActive,
    outlineColor,
    borderRadius,
    outlineWidth,
    designStyle
  } = useIconStore();

  let date;

  useEffect(() => {
    date = new moment(
      `${year}-${`${month + 1}`.padStart(2, '0')}-${`${day}`.padStart(2, 0)}`
    );

    paintDate();

    onUpdate(canvasRef.current);
  }, [
    isHeaderActive,
    headerColor,
    headerHeightFactor,
    headerLabel,
    headerLabelType,
    dateColor,
    dateFormat,
    dateFont,
    dateFontSizeFactor,
    backgroundColor,
    headerLabelFormat,
    headerLabelFont,
    isHeaderLabelActive,
    headerLabelColor,
    headerLabelFontSizeFactor,
    isOutlineActive,
    outlineColor,
    outlineWidth,
    borderRadius,
    year,
    day,
    month,
    size,
    designStyle
  ]);

  /**
   * Paint the canvas for this date
   *
   * @returns {null}
   */
  function paintDate() {
    if (date.month() !== month) {
      return;
    }

    const options = {
      designStyle,
      size,

      backgroundColor,

      isHeaderActive,
      headerColor,
      headerHeight: headerHeightFactor,
      headerLabel,
      headerLabelType,

      isHeaderLabelActive,
      headerLabelColor,
      headerLabelFormat,
      headerLabelFontSize: headerLabelFontSizeFactor,
      headerLabelFont,

      dateColor,
      dateFormat,
      dateFontSize: dateFontSizeFactor,
      dateFont,

      isOutlineActive,
      outlineColor,
      outlineWidth,

      borderRadius: parseInt(borderRadius, 10) === 20 ? 0 : borderRadius
    };

    new CanvasPainter(canvasRef.current, date, options).paint();
  }

  return (
    <div className={classes.dateIcon} style={{ width: size }}>
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        data-year={year}
      ></canvas>
    </div>
  );
};

DateIcon.props = {
  year: PropTypes.number.isRequired,
  month: PropTypes.number.isRequired,
  day: PropTypes.number.isRequired,
  size: PropTypes.number.isRequired,
  onUpdate: PropTypes.func
};

DateIcon.defaultProps = {
  onUpdate: () => { }
};

export default DateIcon;

import moment from 'moment/min/moment-with-locales.min';
import displayDefaults from './displayDefaults.legacy.js';

export default class CanvasPainter {
  /**
   * Paint canvas using provided details
   *
   * @param {HTMLElement}   canvas                      Canvas element to be painted on to
   * @param {moment.Moment} dateMoment                  moment js instance for date being rendered
   * @param {Object}        options
   * @param {int}             options.size              Value used for width and height of icon
   * @param {int}             options.backgroundColor   Colour value for this UI element, if it's visible
   * @param {int}             options.isHeaderActive    Flag to indicate if this UI element is showing
   * @param {int}             options.headerColor       Colour value for this UI element, if it's visible
   * @param {int}             options.headerHeight      Height of the header section
   * @param {int}             options.headerLabel       The style of label to display in the header. Either Header Label or Month
   * @param {int}             options.isHeaderLabelActive Flag to indicate if this UI element is showing
   * @param {int}             options.headerLabelColor    Colour value for this UI element, if it's visible
   * @param {int}             options.headerLabelFormat   Format of the header label, using momentjs date formatting
   * @param {int}             options.headerLabelFontSize Font size for Header Label label
   * @param {int}             options.headerLabelFont     Font for Header Label label
   * @param {int}             options.dateColor         Colour value for this UI element, if it's visible
   * @param {int}             options.dateFormat        Format of the date value, using momentjs date formatting
   * @param {int}             options.dateFontSize      Font size for date value
   * @param {int}             options.dateFont          Font for date value
   * @param {int}             options.isOutlineActive   Flag to indicate if this UI element is showing
   * @param {int}             options.outlineColor      Colour value for this UI element, if it's visible
   * @param {int}             options.outlineWidth      Percentage of the overage width of the icon that should be made up by the outline width
   * @param {int}             options.borderRadius
   * @param {Boolean}         options.includeEmptyDays
   *
   * @returns {HTMLElement}
   */
  constructor(canvas, dateMoment, options = displayDefaults) {
    this.canvas = canvas;
    this.canvasSize = options.size;
    this.ctx = this.canvas.getContext('2d');
    this.dateMoment = dateMoment;
    // Deconstruct properties that result from merging default values with the provided values
    // This will allow all properties to be optional, with default values being used instead if a property is missed
    this.options = { ...displayDefaults, ...options };

    // Outline width is a percentage of the width of the icon.
    this.options.outlineWidth =
      this.options.size * (this.options.outlineWidth / 100);

    // Outline is placed in the centre of the edge of the drawing, meaning half of the line would be cut off if we don't
    // adjust the overall size
    this.options.size =
      this.options.size -
      (this.options.isOutlineActive ? this.options.outlineWidth : 0);
  }

  /**
   * Remove everything from the canvas
   *
   * @returns {null}
   */
  clearCanvas() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Draws a rounded rectangle using the current state of the canvas.
   * If you omit the last three params, it will draw a rectangle
   * outline with a 5 pixel border radius
   *
   * @param {Object}        options
   * @param {Number}        options.x         The top left x coordinate
   * @param {Number}        options.y         The top left y coordinate
   * @param {Number}        options.width     The width of the rectangle
   * @param {Number}        options.height    The height of the rectangle
   * @param {Number|Object} options.borderRadius    [Optional] Radius for all 4 sides, or object with specific radii. Default `5`
   * @param {Number}        options.borderRadius.tl Top left border radii
   * @param {Number}        options.borderRadius.tr Top right border radii
   * @param {Number}        options.borderRadius.br Bottom right border radii
   * @param {Number}        options.borderRadius.bl Bottom left border radii
   * @param {Boolean}       options.fill      [Optional] Whether to fill the rectangle. Default `false`
   * @param {Boolean}       options.stroke    [Optional] Whether to stroke the rectangle. Default `true`
   *
   * @returns {null}
   */
  roundRectangle(options) {
    const { x, y, width, height, fill = false, stroke = true } = options;
    let { radius = 5 } = options;

    if (typeof radius === 'number') {
      radius = { tl: radius, tr: radius, br: radius, bl: radius };
    } else {
      const defaultRadius = { tl: 0, tr: 0, br: 0, bl: 0 };
      for (const side in defaultRadius) {
        radius[side] = radius[side] || defaultRadius[side];
      }
    }

    this.ctx.beginPath();
    this.ctx.moveTo(x + radius.tl, y);
    this.ctx.lineTo(x + width - radius.tr, y);
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
    this.ctx.lineTo(x + width, y + height - radius.br);
    this.ctx.quadraticCurveTo(
      x + width,
      y + height,
      x + width - radius.br,
      y + height
    );
    this.ctx.lineTo(x + radius.bl, y + height);
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
    this.ctx.lineTo(x, y + radius.tl);
    this.ctx.quadraticCurveTo(x, y, x + radius.tl, y);
    this.ctx.closePath();

    if (fill) this.ctx.fill();

    if (stroke) this.ctx.stroke();
  }

  drawBackground() {
    this.ctx.fillStyle = this.options.backgroundColor;
    this.roundRectangle({
      x: this.options.outlineWidth / 2,
      y: this.options.outlineWidth / 2,
      width: this.options.size,
      height: this.options.size,
      radius: this.options.borderRadius
        ? this.options.size / this.options.borderRadius
        : 0,
      fill: true,
      stroke: false
    });
  }

  drawHeader() {
    this.ctx.fillStyle = this.options.headerColor;
    this.roundRectangle({
      x: this.options.outlineWidth / 2,
      y: this.options.outlineWidth / 2,
      width: this.options.size,
      height: this.options.size / this.options.headerHeight,
      radius: {
        tr: this.options.borderRadius
          ? this.options.size / this.options.borderRadius
          : 0,
        tl: this.options.borderRadius
          ? this.options.size / this.options.borderRadius
          : 0,
        br: 0,
        bl: 0
      },
      fill: true,
      stroke: false
    });
  }

  drawHeaderLabel() {
    let format = '';
    switch (this.options.headerLabelFormat) {
      case 'full':
        format =
          this.options.designStyle === 'dates' &&
          this.options.headerLabelType === 'days'
            ? 'dddd'
            : 'MMMM';
        break;
      case 'mid':
        format =
          this.options.designStyle === 'dates' &&
          this.options.headerLabelType === 'days'
            ? 'ddd'
            : 'MMM';
        break;
      case 'minimal':
        format = 'dd';
        break;
    }

    const headerLabel = this.dateMoment.format(format);

    this.ctx.fillStyle = this.options.headerLabelColor;
    this.ctx.font = `${this.canvasSize / this.options.headerLabelFontSize}px ${
      this.options.headerLabelFont
    }`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    const x = this.canvasSize / 2;
    // headerHeight is a "height factor" compared to the overall height of the icon.
    // A value of 1 means it's 1:1 with the size of the icon. A value of 4 means it's 1:4 the size of the icon, meaning
    // it's 25% of the height.
    // Need to align the label to the middle of the space between the bottom edge of the outline, and the bottom edge
    // of the header
    const headerSize = this.canvasSize / this.options.headerHeight;
    const headerHeightExcludingOutline = headerSize - this.options.outlineWidth;
    const y = headerHeightExcludingOutline / 2 + this.options.outlineWidth;
    this.ctx.fillText(headerLabel, x, y);
  }

  drawDate() {
    if (this.options.skipDate) {
      return null;
    }

    let format = '';
    switch (this.options.dateFormat) {
      case 'full':
        format = this.options.designStyle === 'dates' ? 'DD' : 'MM';
        break;
      case 'minimal':
        format = this.options.designStyle === 'dates' ? 'D' : 'M';
        break;
      case 'ordinal':
        format = this.options.designStyle === 'dates' ? 'Do' : 'Mo';
        break;
    }

    const dayDate = this.dateMoment.format(format);
    this.ctx.fillStyle = this.options.dateColor;
    this.ctx.font = `${this.options.size / this.options.dateFontSize}px ${
      this.options.dateFont
    }`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    // Vertically centre the date in the remaining height of the icon, after the header height is subtracted
    const headerHeight =
      !this.options.isHeaderLabelActive && !this.options.isHeaderActive
        ? 0
        : this.options.size / this.options.headerHeight;
    const availableHeight = this.options.size - headerHeight;
    this.ctx.fillText(
      `${dayDate}`,
      this.options.size / 2,
      headerHeight + availableHeight / 2
    );
  }

  drawOutline() {
    this.ctx.strokeStyle = this.options.outlineColor;
    this.ctx.lineWidth = this.options.outlineWidth;

    this.roundRectangle({
      x: this.options.outlineWidth / 2,
      y: this.options.outlineWidth / 2,
      width: this.options.size,
      height: this.options.size,
      radius: this.options.borderRadius
        ? this.options.size / this.options.borderRadius
        : 0,
      fill: false,
      stroke: true
    });
  }

  /**
   * Paint the canvas
   *
   * @returns {HTMLCanvasElement}
   */
  paint() {
    this.clearCanvas();

    this.drawBackground();

    if (this.options.isHeaderActive) {
      this.drawHeader();
    }

    if (this.options.isHeaderLabelActive) {
      this.drawHeaderLabel();
    }

    this.drawDate();

    if (this.options.isOutlineActive) {
      this.drawOutline();
    }

    return this.canvas;
  }

  /**
   * Generate an icon for every day of the year
   *
   * @param {Object} options The display options for the icons
   * @param {int}     options.size                Value used for width and height of icon
   * @param {int}     options.displayCalendarYear The calendar year that the icons are being generated for
   * @param {int}     options.backgroundColor     Colour value for this UI element, if it's visible
   * @param {int}     options.isHeaderActive      Flag to indicate if this UI element is showing
   * @param {int}     options.headerColor         Colour value for this UI element, if it's visible
   * @param {int}     options.headerHeight        Height of the header section
   * @param {int}     options.isHeaderLabelActive   Flag to indicate if this UI element is showing
   * @param {int}     options.headerLabelColor      Colour value for this UI element, if it's visible
   * @param {int}     options.headerLabelFormat     Format of the header label, using momentjs date formatting
   * @param {int}     options.headerLabelFontSize   Font size for Header Label label
   * @param {int}     options.headerLabelFont       Font for Header Label label
   * @param {string}  options.headerLabelType       Label to place in the header. Days of week or month names
   * @param {int}     options.dateColor           Colour value for this UI element, if it's visible
   * @param {int}     options.dateFormat          Format of the date value, using momentjs date formatting
   * @param {int}     options.dateFontSize        Font size for date value
   * @param {int}     options.dateFont            Font for date value
   * @param {int}     options.isOutlineActive     Flag to indicate if this UI element is showing
   * @param {int}     options.outlineColor        Colour value for this UI element, if it's visible
   * @param {Boolean} options.includeEmptyDays    Flag indicating if the user wants icons of the days of the week without date
   * @param {string}  options.designStyle         Design style that the user worked on. "dates" or "months"
   *
   * @returns {{ canvas: HTMLElement, date: string }[]} Array of objects
   */
  static GenerateIcons(options) {
    // loop through every day of the year!
    const startMoment = moment(`${options.displayCalendarYear}-01-01`);
    const endMoment = moment(`${options.displayCalendarYear}-12-31`);

    const iteratingMoment = moment(startMoment);

    const canvases = [];
    // Paint all canvases
    for (
      ;
      iteratingMoment.isBefore(endMoment) || iteratingMoment.isSame(endMoment);
      iteratingMoment.add(
        1,
        options.designStyle === 'dates' ? 'days' : 'months'
      )
    ) {
      const canvas = document.createElement('canvas'); // Create a canvas element in memory
      canvas.width = options.size;
      canvas.height = options.size;

      new CanvasPainter(canvas, iteratingMoment, options).paint();

      canvases.push({
        canvas,
        date: iteratingMoment.format('YYYY-MM-DD')
      });
    }

    let blankCanvases = [];
    if (options.includeEmptyDays) {
      if (
        options.designStyle === 'months' ||
        options.headerLabelType === 'months'
      ) {
        blankCanvases = CanvasPainter.GenerateBlankMonths({
          ...options,
          skipDate: true // Can't use options.includeEmptyDays because it would be true for the entire icon set, meaning no dates would be rendered
        });
      } else {
        blankCanvases = CanvasPainter.GenerateBlankDaysOfWeek({
          ...options,
          skipDate: true
        });
      }
    }

    return [...canvases, ...blankCanvases];
  }

  static GenerateBlankDaysOfWeek(options) {
    const canvas = document.createElement('canvas'); // Create a canvas element in memory
    canvas.width = options.size;
    canvas.height = options.size;

    const iteratingMoment = moment(`2019-02-03`); // Sunday
    const endMoment = moment(`2019-02-09`); // Saturday

    const canvases = [];

    for (
      ;
      iteratingMoment.isBefore(endMoment) || iteratingMoment.isSame(endMoment);
      iteratingMoment.add(1, 'days')
    ) {
      const canvas = document.createElement('canvas'); // Create a canvas element in memory
      canvas.width = options.size;
      canvas.height = options.size;

      new CanvasPainter(canvas, iteratingMoment, {
        ...options,
        isBlankDate: true
      }).paint();

      canvases.push({
        canvas,
        date: iteratingMoment.format('YYYY-MM-DD'),
        isBlankDate: true
      });
    }

    return canvases;
  }

  static GenerateBlankMonths(options) {
    const canvas = document.createElement('canvas'); // Create a canvas element in memory
    canvas.width = options.size;
    canvas.height = options.size;

    const iteratingMoment = moment(`2019-01-05`); // Sunday
    const endMoment = moment(`2019-12-05`); // Saturday

    const canvases = [];

    for (
      ;
      iteratingMoment.isBefore(endMoment) || iteratingMoment.isSame(endMoment);
      iteratingMoment.add(1, 'months')
    ) {
      const canvas = document.createElement('canvas'); // Create a canvas element in memory
      canvas.width = options.size;
      canvas.height = options.size;

      new CanvasPainter(canvas, iteratingMoment, {
        ...options,
        isBlankDate: true
      }).paint();

      canvases.push({
        canvas,
        date: iteratingMoment.format('YYYY-MM-DD'),
        isBlankDate: true
      });
    }

    return canvases;
  }
}

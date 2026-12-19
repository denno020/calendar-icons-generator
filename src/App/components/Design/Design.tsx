import { useCallback, useState } from 'react';
// import { default as ReactAdSense } from 'react-adsense';
import canvasToFavicon from '@/lib/canvas-to-favicon';
// import { AdSense } from '@/components';
import DateIcon, { DATE_ICON_PADDING } from '@/App/components/DateIcon';
// import DesignPreviews from '@/App/components/DesignPreviews';

import classes from './Design.module.css';

/**
 * Design preview component
 * This will be displayed much larger than the other icon previews, so people can get a better look at what they're changing
 *
 * @returns {*}
 */
const Design = () => {
  const [canvasSize, setCanvasSize] = useState(400);

  const todayDate = new Date();
  const today = {
    day: todayDate.getDate(),
    month: todayDate.getMonth(),
    year: todayDate.getFullYear()
  };

  // https://reactjs.org/docs/hooks-faq.html#how-can-i-measure-a-dom-node
  const measuredRef = useCallback(node => {
    if (!node) {
      return;
    }

    const width = node.getBoundingClientRect().width;
    const height = node.getBoundingClientRect().height;
    const size = width > height ? height : width;
    const paddingSize = 2 * DATE_ICON_PADDING;
    setCanvasSize(size - paddingSize);
  }, []);

  return (
    <div className={classes.designContainer}>
      <div className={classes.canvasContainer} ref={measuredRef}>
        {canvasSize !== null && (
          <div className={classes.designPanel}>
            <DateIcon
              year={today.year}
              month={today.month}
              day={today.day}
              size={canvasSize}
              onUpdate={canvas => {
                canvasToFavicon(canvas, document);
              }}
            />
          </div>
        )}
      </div>
      {/* <div className={classes.adsenseContainer}>
        <ReactAdSense.Google
          style={{
            display: 'inline-block',
            width: '728px',
            height: '90px',
            margin: '0 auto'
          }}
          client="ca-pub-8235545116983936"
          slot="3322927447"
          format=""
          responsive="false"
        />
      </div> */}
    </div>
  );
};

export default Design;

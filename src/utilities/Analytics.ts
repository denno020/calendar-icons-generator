import { event as gtagEvent } from '../lib/gtag';
import displayDefaults from '../displayDefaults';

export const CATEGORY_CUSTOMIZATION = 'customization';
export const CATEGORY_GENERATE = 'generate';
export const CATEGORY_PERFORMANCE = 'performance';
export const CATEGORY_PAYPALME = 'paypal_me';

/**
 * Class Analytics
 */
export default class Analytics {
    /**
     * Save a colour used for any element
     */
    static ColourUsed(colour: string) {
        Analytics.FireEvent(colour, {
            category: CATEGORY_CUSTOMIZATION,
            label: 'Colour'
        });
    }

    /**
     * Save the colour used for one of the elements when generating icons
     */
    static ColourUsedOnElement(element: string, colour: string) {
        Analytics.FireEvent(colour, {
            category: CATEGORY_CUSTOMIZATION,
            label: `${element} Colour`
        });

        Analytics.ColourUsed(colour);
    }

    /**
     * Save elements that have been disabled when generating icons
     */
    static ElementDisabled(element: string) {
        Analytics.FireEvent(element, {
            category: CATEGORY_CUSTOMIZATION,
            label: 'Element Disabled'
        });
    }

    /**
     * Save the font used in elements
     */
    static ElementFont(element: string, font: string) {
        Analytics.FireEvent(font, {
            category: CATEGORY_CUSTOMIZATION,
            label: `${element} Font`
        });
    }

    /**
     * Save the format of the date used on the element
     */
    static DateFormat(element: string, format: string) {
        Analytics.FireEvent(`${format}`, {
            category: CATEGORY_CUSTOMIZATION,
            label: `${element} Format`
        });
    }

    /**
     * Save Header related customizations
     */
    static SaveHeaderCustomizations(options: any) {
        const { isHeaderActive, headerColor, headerHeight } = options;

        if (!isHeaderActive) {
            Analytics.ElementDisabled('header');
            return;
        }

        Analytics.ColourUsedOnElement('Header', headerColor);

        const headerHeightVal =
            displayDefaults.headerHeightFactor !== headerHeight
                ? headerHeight
                : 'default';
        Analytics.FireEvent(headerHeightVal, {
            category: CATEGORY_CUSTOMIZATION,
            label: 'Header Size'
        });
    }

    /**
     * Save Header Label related customizations
     */
    static SaveHeaderLabelCustomisations(options: any) {
        const {
            isHeaderLabelActive,
            headerLabelColor,
            headerLabelFormat,
            headerLabelFontSize,
            headerLabelFont
        } = options;
        const elementName = 'Header Label';
        const elementId = 'day_of_week';

        if (!isHeaderLabelActive) {
            Analytics.ElementDisabled(elementId);
            return;
        }

        Analytics.ColourUsedOnElement(elementName, headerLabelColor);
        const headerLabelFontSizeVal =
            displayDefaults.headerLabelFontSizeFactor !== headerLabelFontSize
                ? headerLabelFontSize
                : 'default';
        Analytics.FireEvent(headerLabelFontSizeVal, {
            category: CATEGORY_CUSTOMIZATION,
            label: `${elementName} Date Format`
        });

        const headerLabelFormatVal =
            displayDefaults.headerLabelFormat !== headerLabelFormat
                ? headerLabelFormat
                : 'default';
        Analytics.DateFormat(elementName, headerLabelFormatVal);

        Analytics.ElementFont(elementName, headerLabelFont);
    }

    /**
     * Save Date related customizations
     */
    static SaveDateCustomizations(options: any) {
        const { dateColor, dateFormat, dateFontSize, dateFont } = options; // eslint-disable-line no-unused-vars
        const elementName = 'Date';
        // const elementId = 'date'; // unused

        Analytics.ColourUsedOnElement(elementName, dateColor);
        const dateFormatVal =
            displayDefaults.dateFormat !== dateFormat ? dateFormat : 'default';
        Analytics.DateFormat(elementName, dateFormatVal);

        const dateFontSizeVal =
            displayDefaults.dateFontSizeFactor !== dateFontSize
                ? dateFontSize
                : 'default';
        Analytics.FireEvent(dateFontSizeVal, {
            category: CATEGORY_CUSTOMIZATION,
            label: `${elementName} Format` // legacy label
        });
    }

    /**
     * Save Outline related customizations
     */
    static SaveOutlineCustomisations(options: any) {
        const { isOutlineActive, outlineColor } = options;
        const elementName = 'Outline';
        const elementId = 'outline';

        if (!isOutlineActive) {
            Analytics.ElementDisabled(elementId);
            return;
        }

        Analytics.ColourUsedOnElement(elementName, outlineColor);
    }

    /**
     * Track the number of icon packs that are generated
     */
    static IconsGenerated(options: any) {
        Analytics.FireEvent('icons_created', {
            category: CATEGORY_GENERATE,
            label: options.displayCalendarYear
        });

        // Track the colours that the user has used, and any changes they've made to the default sizes/fonts
        Analytics.ColourUsedOnElement('Background', options.backgroundColor);
        Analytics.SaveHeaderCustomizations(options);
        Analytics.SaveHeaderLabelCustomisations(options);
        Analytics.SaveDateCustomizations(options);
        Analytics.SaveOutlineCustomisations(options);
    }

    /**
     * Log the time it takes for the system font list to be built up
     */
    static FontListBuildTime(value: number) {
        Analytics.LogTiming('detect_fonts_duration', value, 'Font List Building');
    }

    /**
     * Save the time it took for a set of icons to generate
     */
    static LogTiming(name: string, time: number, category: string = 'Icon Generation') {
        Analytics.FireTiming(name, time, category);
    }

    /**
     * Send event to GA to track if people are dismissing the paypal.me support link, or if they're showing it
     */
    static FirePaypalMeInteraction() {
        Analytics.FireEvent('clicked', {
            category: CATEGORY_PAYPALME // Fixed: was event_category in legacy code call, need to match signature or fix
            // Legacy code was `Analytics.FireEvent('clicked', { event_category: CATEGORY_PAYPALME })`
            // FireEvent expects (eventAction, eventOptions) where eventOptions matches gtagEvent props
        });
    }

    /**
     * Track when users add a custom font to the app
     */
    static FireFeatureUsed(feature: string) {
        // Legacy called `Analytics.FireEvent(true, ...)` which is weird. 
        // `true` as eventAction? 
        // Looking at legacy code: static FireFeatureUsed(feature) { Analytics.FireEvent(true, { category: CATEGORY_CUSTOMIZATION, label: feature }); }
        // Probably 'true' stringified is the action?
        Analytics.FireEvent('used', {
            category: CATEGORY_CUSTOMIZATION,
            label: feature
        });
    }

    /**
     * Fire the user timing request to GA
     */
    static FireTiming(name: string, time: number, category: string) {
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            console.log(name, time, category);
            return;
        }

        gtagEvent({
            action: 'timing_complete',
            // name: name, // gtag event signature in lib/gtag.ts uses action, category, label, value. 
            // Timing events in GA4 are different. Legacy might be UA.
            // For now mapping to event
            category: category,
            label: name,
            value: time
        });
    }

    /**
     * Fire an event on Google Analytics
     */
    static FireEvent(eventAction: string, eventOptions: { category?: string; label?: string; value?: number }) {
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            console.log(eventAction, eventOptions);
            return;
        }

        gtagEvent({
            action: eventAction,
            ...eventOptions
        });
    }
}

export default {
    size: 100,
    displayCalendarYear: new Date().getFullYear(), // Removed hardcoded 2022 fallback
    designStyle: 'dates',

    backgroundColor: '#FFFFFF',

    isHeaderActive: true,
    headerColor: '#000000',
    headerHeightFactor: 4,

    isHeaderLabelActive: true,
    headerLabelColor: '#FFFFFF',
    headerLabelFormat: 'full',
    headerLabelFontSizeFactor: 5.5,
    headerLabelFont: 'sans-serif',

    dateColor: '#000000',
    dateFontSizeFactor: 2,
    dateFormat: 'full',
    dateFont: 'sans-serif',

    isOutlineActive: true,
    outlineColor: '#000000',
    outlineWidth: 0.5,

    radius: 15,

    // Default values found in hooks but not in legacy displayDefaults
    headerHeightPercentage: 25,
    headerLabelFontSizePercentage: 18,
    dateFontSizePercentage: 50,
    headerLabelType: 'days'
};

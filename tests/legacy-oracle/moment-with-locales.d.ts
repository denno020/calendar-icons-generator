// The legacy painter imports moment's bundled-locales build, which ships no types of its own. It's the same API as the
// package root, so moments for the oracle must come from this module: a moment from `moment` has its own global locale.
declare module 'moment/min/moment-with-locales.min' {
  import moment from 'moment';

  export default moment;
}

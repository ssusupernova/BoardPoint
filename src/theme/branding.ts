import type { ImageSourcePropType } from 'react-native';

/**
 * Official BoardPoint logo mark.
 *
 * Transparent PNG (orange / brown / light-blue mark) used for every piece of
 * in-app branding. Expo's Metro typings expose `require`, which is the
 * supported way to bundle a static image in React Native.
 */
export const boardPointLogo: ImageSourcePropType = require('../../assets/images/boardpoint-logo.png');

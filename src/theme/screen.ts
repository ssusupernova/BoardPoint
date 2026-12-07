import { colors } from './colors';
import { layout } from './layout';

/**
 * Shared screen scaffolding: root container, flex filler, decorative sky/cream
 * glows, centered scroll content, and the max-width inner column.
 */
export const screenScaffold = {
  root: {
    flex: 1,
    backgroundColor: colors.ivory,
  },
  flex: {
    flex: 1,
  },
  decorativeCircle: {
    position: 'absolute' as const,
    top: -120,
    right: -110,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(152, 197, 226, 0.22)',
    pointerEvents: 'none' as const,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: layout.contentPaddingHorizontal,
  },
  inner: {
    width: '100%' as const,
    maxWidth: layout.authMaxWidth,
    alignSelf: 'center' as const,
  },
};

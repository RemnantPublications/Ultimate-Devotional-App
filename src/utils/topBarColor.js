import React from 'react';
import {useFocusEffect} from '@react-navigation/native';

import Colors from '@styles/Colors';

// The color of the top safe area (behind the iOS status bar), which
// App.js draws above every screen. It is the app's usual blue unless a
// screen asks for another color while it is showing.
export const DEFAULT_TOP_BAR_COLOR = Colors.themeBlue;

export const TopBarColorContext = React.createContext(() => {});

// Colors the top safe area while the calling screen is focused, and puts
// the usual color back as soon as it loses focus (another tab, a pushed
// screen, or the screen unmounting).
export const useTopBarColor = color => {
  const setTopBarColor = React.useContext(TopBarColorContext);
  useFocusEffect(
    React.useCallback(() => {
      setTopBarColor(color);
      return () => setTopBarColor(DEFAULT_TOP_BAR_COLOR);
    }, [color, setTopBarColor]),
  );
};

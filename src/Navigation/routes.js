import React from 'react';
import auth from '@react-native-firebase/auth';
import {ActivityIndicator} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {GoogleSignin} from '@react-native-google-signin/google-signin';

import Global from '../Styles/Global';
import {AuthContext} from './authProvider';
import {HomeStack} from './home.navigation';
import {LoginScreen} from '../Screens/Login/login';
import {SplashScreen} from '../Screens/Splash/SplashScreen';
import {googleClientId} from '../constants/googleClientId';
import {useDispatch} from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {persistor} from '../Redux/store/store';
import {completePendingErase, eraseDeviceData} from '../utils/deviceDataErase';

const Root = createStackNavigator();

// true when the account still exists, false when Firebase says it is gone,
// null when that cannot be checked (for example offline).
const checkAccountExists = async user => {
  try {
    await user.reload();
    return true;
  } catch (e) {
    return ['auth/user-not-found', 'auth/user-disabled'].includes(e?.code)
      ? false
      : null;
  }
};

export const Routes = () => {
  const [initializing, setInitializing] = React.useState(true);
  const {setUser} = React.useContext(AuthContext);
  const dispatch = useDispatch();
  const firstAuthState = React.useRef(true);
  const [authenticated, setAuthenticated] = React.useState(false);

  React.useEffect(() => {
    GoogleSignin.configure({
      webClientId: googleClientId,
    });

    const subscriber = auth().onAuthStateChanged(onAuthStateChanged);
    return subscriber;
  }, [onAuthStateChanged]);

  const onAuthStateChanged = React.useCallback(
    async user => {
      // Finish any erase left over from an account deletion before this
      // account (or the sign-in screen) is shown. Only the launch check asks
      // Firebase whether the same signed-in account still exists; later
      // changes for that account (a deletion still in progress) leave the
      // marker alone.
      const atLaunch = firstAuthState.current;
      firstAuthState.current = false;
      await completePendingErase({
        storage: AsyncStorage,
        currentUid: user?.uid ?? null,
        accountExists: () => (atLaunch ? checkAccountExists(user) : null),
        erase: uid =>
          eraseDeviceData({dispatch, storage: AsyncStorage, persistor, uid}),
      });
      setUser(user);
      if (initializing) {
        setInitializing(false);
      }
      if (user) {
        setAuthenticated(true);
      } else {
        setAuthenticated(false);
      }
    },
    [initializing, setUser, dispatch],
  );

  if (initializing) {
    return <ActivityIndicator size="small" style={Global.container} />;
  }

  return (
    <NavigationContainer>
      <Root.Navigator
        screenOptions={{
          headerShown: false,
          gestureEnabled: false,
          transitionSpec: {
            open: {
              config: {
                speed: 10,
              },
            },
            close: {
              config: {
                speed: 10,
              },
            },
          },
          headerBackTitle: '',
        }}>
        <Root.Screen name="SplashScreen" component={SplashScreen} />
        <Root.Screen name="HomeStack" component={HomeStack} />
        <Root.Screen name="LoginScreen" component={LoginScreen} />
      </Root.Navigator>
    </NavigationContainer>
  );
};

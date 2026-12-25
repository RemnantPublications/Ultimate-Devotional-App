import React from 'react';
import DeviceInfo from 'react-native-device-info';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {CommonActions, useNavigation} from '@react-navigation/native';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
} from 'react-native';

import styles from './styles';
import Colors from '@styles/Colors';
import Global from '@styles/Global';
import {useTheme} from '@theme/ThemeProvider';
import {Toggle} from '@components/Toggle/Toggle';
import {StackScreens} from '@constants/Constants';
import {AuthContext} from '@navigation/authProvider';
import {DeleteAccountConfirmBox} from '@components/ConfirmDeleteAccount/confirm'; // New import
import {ToggleMessage} from '@components/Toggle/ToggleMessage';
import {ConfirmBox} from '@components/ConfirmBox/confirmBox';
import {Platform} from 'react-native';
import {useDispatch} from 'react-redux';
import {resetAccountState} from '@utils/accountState';
import {deleteAccount, deletionErrorMessage} from '@utils/accountDeletion';
import {createFirebaseDeletionSteps} from '@utils/accountDeletionFirebase';
import {eraseDeviceData} from '@utils/deviceDataErase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {persistor} from '../../Redux/store/store';

const menuItems = [
  {
    iconName: 'timer',
    itemTitle: 'Daily Reminder',
    navigateTo: StackScreens.ReminderScreen,
  },
  {
    iconName: 'bookmark',
    itemTitle: 'Bookmarks',
    navigateTo: StackScreens.BookmarkScreen,
  },
  {
    iconName: 'highlight',
    itemTitle: 'Highlights',
    navigateTo: StackScreens.HighlightScreen,
  },
  {
    iconName: 'payment',
    itemTitle: 'Subscription',
    navigateTo: StackScreens.PaywallScreen,
  },
  ...(Platform.OS === 'android'
    ? [
        {
          iconName: 'card-giftcard',
          itemTitle: 'Claim Coupon',
          navigateTo: StackScreens.CouponScreen,
        },
      ]
    : []),
  {
    iconName: 'delete-forever',
    itemTitle: 'Delete Account',
  },
];

const MenuItems = ({iconName, navigateTo, itemTitle, onPress}) => {
  const navigation = useNavigation();
  const {colors} = useTheme();
  const darkMode = {
    background: {
      backgroundColor: colors.background,
    },
    text: {
      color: colors.text,
    },
  };
  return (
    <View style={styles.reminder}>
      <Icon name={iconName} size={25} color={Colors.gray600} />
      <TouchableOpacity
        style={styles.dailyReminder}
        onPress={
          onPress
            ? onPress
            : navigateTo
            ? () => navigation.navigate(navigateTo)
            : null
        }>
        <Text style={[styles.reminderText, darkMode.text]}>{itemTitle}</Text>
      </TouchableOpacity>
    </View>
  );
};

export const ProfileScreen = ({navigation}) => {
  const {colors} = useTheme();
  const {user, setUser, logout} = React.useContext(AuthContext);
  const dispatch = useDispatch();
  const [confirmLogout, setConfirmLogout] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false); // State for delete confirmation
  const [deleting, setDeleting] = React.useState(false);
  // On by default, so a deleted account's prayers and bookmarks are not left
  // for the next person who signs in on this device. They can opt out.
  const [eraseDevice, setEraseDevice] = React.useState(true);

  const confirmLogoutHandler = action => {
    setConfirmLogout(action);
  };

  const confirmDeleteHandler = action => {
    setConfirmDelete(action);
    setEraseDevice(true);
  };

  const logoutConfirm = async () => {
    setConfirmLogout(false);
    // Only after a successful sign-out, so a failed one changes nothing.
    if (await logout()) {
      resetAccountState(dispatch);
    }
  };

  // Success is only shown after the account has actually been deleted.
  const deleteAccountConfirm = async () => {
    if (deleting) {
      return;
    }
    setDeleting(true);
    const uid = user?.uid;
    const shouldErase = eraseDevice;
    const steps = createFirebaseDeletionSteps({
      setUser,
      clearAccountState: () => resetAccountState(dispatch),
    });
    try {
      await deleteAccount({user, steps});
      // Device data is erased only after the account itself is gone, so a
      // failed deletion never loses anything.
      const erased = shouldErase
        ? await eraseDeviceData({
            dispatch,
            storage: AsyncStorage,
            persistor,
            uid,
          })
        : null;
      setConfirmDelete(false);
      setEraseDevice(true);
      Alert.alert(
        'Account Deleted',
        'Your account and the highlights saved to it have been deleted.' +
          (erased === true
            ? ' Prayers, bookmarks and search history were erased from this device.'
            : erased === false
            ? ' Some prayers, bookmarks or search history may still be on this device.'
            : ' Prayers and bookmarks are still saved on this device.'),
      );
    } catch (e) {
      const message = deletionErrorMessage(e);
      if (message) {
        Alert.alert('Account Not Deleted', message);
      }
    } finally {
      setDeleting(false);
    }
  };

  React.useEffect(() => {
    if (!user) {
      navigation?.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{name: StackScreens.SplashScreen}],
        }),
      );
    }
  }, [user, navigation]);

  const darkMode = {
    background: {
      backgroundColor: colors.background,
    },
    text: {
      color: colors.text,
    },
  };

  return (
    <View style={[Global.container, darkMode.background]}>
      <View style={styles.profileContainer}>
        <View style={styles.content}>
          <View style={styles.userAvatar}>
            <Image
              source={{uri: user?.photoURL}}
              style={styles.userAvatarImg}
            />
          </View>

          <View style={styles.userInfo}>
            <Text style={[styles.userName, darkMode.text]}>
              {user?.displayName}
            </Text>
            <Text style={[styles.userEmail, darkMode.text]}>{user?.email}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.bodySection}>
        <View style={[styles.darkModeToggle, darkMode.background]}>
          <ToggleMessage />
          <Toggle />
        </View>

        {menuItems.map((item, index) => (
          <MenuItems
            key={index}
            iconName={item.iconName}
            itemTitle={item.itemTitle}
            onPress={
              item.itemTitle === 'Delete Account'
                ? () => confirmDeleteHandler(true)
                : () => item.navigateTo && navigation.navigate(item.navigateTo)
            }
          />
        ))}
      </ScrollView>

      <Text style={styles.appVersion}>
        App version: {DeviceInfo.getVersion()}
      </Text>

      <View style={styles.logOutSection}>
        <Text style={styles.logOutText}>Logout</Text>
        <TouchableOpacity onPress={() => confirmLogoutHandler(true)}>
          <Icon name="logout" size={25} color={Colors.gray100} />
        </TouchableOpacity>

        <ConfirmBox
          visible={confirmLogout}
          pressHandler={confirmLogoutHandler}
          title="Logout"
          buttonTitle="logout"
          from="profile"
          onPressAction={logoutConfirm}
          user={user}
          navigation={navigation}
        />
      </View>

      {/* Delete Account Button */}
      <View>
        <DeleteAccountConfirmBox // Use the new delete account confirmation box
          visible={confirmDelete}
          pressHandler={confirmDeleteHandler}
          title="Delete Account"
          buttonTitle="Delete"
          from="profile"
          onPressAction={deleteAccountConfirm}
          busy={deleting}
          eraseDeviceData={eraseDevice}
          onToggleEraseDeviceData={setEraseDevice}
          user={user}
          navigation={navigation}
        />
      </View>
    </View>
  );
};

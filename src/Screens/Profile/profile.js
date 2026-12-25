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
import {
  PREPARE_FAILED,
  deleteAccountAndDeviceData,
  eraseDeviceData,
} from '@utils/deviceDataErase';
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

  const confirmLogoutHandler = action => {
    setConfirmLogout(action);
  };

  const confirmDeleteHandler = action => {
    setConfirmDelete(action);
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
    const steps = createFirebaseDeletionSteps({
      setUser,
      clearAccountState: () => resetAccountState(dispatch),
    });
    try {
      // Device data is erased only after the account itself is gone, so a
      // failed deletion never loses anything. If the erase cannot finish now,
      // it is finished the next time the app opens, before anyone else's
      // account is shown.
      const {erased} = await deleteAccountAndDeviceData({
        uid,
        storage: AsyncStorage,
        runDeletion: () => deleteAccount({user, steps}),
        erase: () =>
          eraseDeviceData({dispatch, storage: AsyncStorage, persistor, uid}),
      });
      setConfirmDelete(false);
      Alert.alert(
        'Account Deleted',
        erased
          ? 'Your account, its highlights, and the prayers, bookmarks and search history on this device have been permanently deleted.'
          : 'Your account and its highlights have been deleted. Some prayers, bookmarks or search history are still on this device; they will be erased the next time the app opens.',
      );
    } catch (e) {
      const message =
        e?.code === PREPARE_FAILED
          ? 'Your account could not be deleted because this device could not be prepared. Nothing was deleted. Please try again.'
          : deletionErrorMessage(e);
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
          buttonTitle="Delete permanently"
          from="profile"
          onPressAction={deleteAccountConfirm}
          busy={deleting}
          user={user}
          navigation={navigation}
        />
      </View>
    </View>
  );
};

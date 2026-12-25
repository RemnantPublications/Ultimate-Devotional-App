import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  TouchableWithoutFeedback,
  ActivityIndicator,
  ScrollView,
  Linking,
  Platform,
} from 'react-native';

import {styles} from './styles';
import Colors from '../../Styles/Colors';
import {useTheme} from '../../theme/ThemeProvider';

export const DELETE_ACCOUNT_DESCRIPTION =
  'This permanently deletes your account and the highlights saved to it. ' +
  'You will be asked to sign in again to confirm.';

export const DEVICE_DATA_KEEP_NOTICE =
  'Your prayers and bookmarks are saved only on this device, not in your ' +
  'account. If you choose not to erase them, they stay on this device and ' +
  'anyone who signs in on it will be able to see them.';

export const DEVICE_DATA_ERASE_LABEL =
  'Also erase the prayers, bookmarks and search history saved on this ' +
  'device. This cannot be undone.';

export const SUBSCRIPTION_NOTICE =
  'Deleting your account does not cancel a Premium subscription. ' +
  'To stop being charged, cancel it in your subscriptions first.';

export const MANAGE_SUBSCRIPTIONS_URL = Platform.select({
  ios: 'https://apps.apple.com/account/subscriptions',
  default: 'https://play.google.com/store/account/subscriptions',
});

export const DeleteAccountConfirmBox = ({
  visible,
  pressHandler,
  title,
  buttonTitle,
  onPressAction,
  busy = false,
  eraseDeviceData = true,
  onToggleEraseDeviceData,
}) => {
  const {colors} = useTheme();
  const darkMode = {
    background: {
      backgroundColor: colors.background,
    },
    text: {
      color: colors.text,
    },
  };
  const close = () => !busy && pressHandler(false);

  return (
    <Modal visible={visible} animationType="fade" transparent={true}>
      <TouchableOpacity style={styles.confirmModal} onPress={close}>
        <TouchableWithoutFeedback>
          <View style={[styles.modalView, darkMode.background]}>
            <View>
              <Text style={[styles.buttonTitleText, darkMode.text]}>
                {title}?
              </Text>
            </View>

            <ScrollView
              style={styles.descScroll}
              contentContainerStyle={styles.confirmDesc}>
              <Text style={styles.confirmDescText}>
                {DELETE_ACCOUNT_DESCRIPTION}
              </Text>
              <Text style={[styles.confirmDescText, styles.notice]}>
                {DEVICE_DATA_KEEP_NOTICE}
              </Text>
              <TouchableOpacity
                testID="erase-device-data"
                style={styles.checkboxRow}
                accessibilityRole="checkbox"
                accessibilityState={{checked: eraseDeviceData, disabled: busy}}
                disabled={busy}
                onPress={() => onToggleEraseDeviceData?.(!eraseDeviceData)}>
                <View
                  style={[
                    styles.checkbox,
                    eraseDeviceData && styles.checkboxChecked,
                  ]}>
                  {eraseDeviceData ? (
                    <Text style={styles.checkboxMark}>✓</Text>
                  ) : null}
                </View>
                <Text style={[styles.confirmDescText, styles.checkboxLabel]}>
                  {DEVICE_DATA_ERASE_LABEL}
                </Text>
              </TouchableOpacity>
              <Text style={[styles.confirmDescText, styles.notice]}>
                {SUBSCRIPTION_NOTICE}
              </Text>
              <TouchableOpacity
                accessibilityRole="link"
                disabled={busy}
                onPress={() => Linking.openURL(MANAGE_SUBSCRIPTIONS_URL)}>
                <Text style={styles.linkText}>Manage subscriptions</Text>
              </TouchableOpacity>
            </ScrollView>

            {busy ? (
              <View style={styles.confirmButtons}>
                <ActivityIndicator color={Colors.themeBlue} />
                <Text style={styles.busyText}>Deleting…</Text>
              </View>
            ) : (
              <View style={styles.confirmButtons}>
                <TouchableOpacity onPress={close}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => onPressAction()}>
                  <Text style={styles.actionText}>{buttonTitle}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </TouchableWithoutFeedback>
      </TouchableOpacity>
    </Modal>
  );
};

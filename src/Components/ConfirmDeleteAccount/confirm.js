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

export const DEVICE_DATA_ERASE_NOTICE =
  'Deleting your account also permanently erases all prayers, bookmarks ' +
  'and search history saved on this device. They are saved only on this ' +
  'device, so they cannot be recovered. This cannot be undone.';

export const CONFIRM_DELETE_BUTTON = 'Delete permanently';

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
              <Text
                testID="device-data-erase-notice"
                style={[styles.confirmDescText, styles.notice, styles.warning]}>
                {DEVICE_DATA_ERASE_NOTICE}
              </Text>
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

                <TouchableOpacity
                  testID="confirm-delete-account"
                  accessibilityRole="button"
                  onPress={() => onPressAction()}>
                  <Text style={styles.actionText}>
                    {buttonTitle || CONFIRM_DELETE_BUTTON}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </TouchableWithoutFeedback>
      </TouchableOpacity>
    </Modal>
  );
};

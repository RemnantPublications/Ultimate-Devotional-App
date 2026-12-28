import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  TouchableWithoutFeedback,
} from 'react-native';

import {styles} from './styles';
import {useTheme} from '../../theme/ThemeProvider';

export const LOGOUT_DESCRIPTION =
  'Your highlights are saved to your account and will be there when you ' +
  'sign in again. Your prayers and bookmarks are saved only on this ' +
  'device, not in your account, and stay on this device after you log out.';

export const DELETE_PRAYER_DESCRIPTION =
  'This prayer is saved only on this device. Once deleted, it cannot be ' +
  'recovered.';

export const ConfirmBox = ({
  visible,
  pressHandler,
  title,
  buttonTitle,
  onPressAction,
  description,
}) => {
  const {colors} = useTheme();
  const darkMode = {
    background: {
      backgroundColor: colors.background,
    },
    text: {
      color: colors.text,
    },
    image: {
      tintColor: colors.tintColor,
    },
    modal: {
      backgroundColor: colors.modal,
    },
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={true}>
      <TouchableOpacity
        style={styles.confirmModal}
        onPress={() => pressHandler(false)}>
        <TouchableWithoutFeedback>
          <View style={[styles.modalView, darkMode.background]}>
            <View>
              <Text style={[styles.buttonTitleText, darkMode.text]}>
                {title}?
              </Text>
            </View>

            <View style={styles.confirmDesc}>
              <Text style={styles.confirmDescText}>
                {description ?? LOGOUT_DESCRIPTION}
              </Text>
            </View>

            <View style={styles.confirmButtons}>
              <TouchableOpacity onPress={() => pressHandler(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => onPressAction()}>
                <Text style={styles.actionText}>{buttonTitle}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </TouchableOpacity>
    </Modal>
  );
};

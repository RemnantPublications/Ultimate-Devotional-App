import React from 'react';
import {View, Image, Pressable, Text} from 'react-native';

import {widthPercentageToDP as wp} from 'react-native-responsive-screen';

import {styles} from './styles';
import {
  getBookCoverSource,
  getCoverAspectRatio,
} from '../../../utils/bookCoverSource';

const COVER_WIDTH = wp('50%');

export const READ_TODAY_LABEL = "Read Today's Devotional";

// The Library's featured devotional: cover, title, year and a prominent
// button that opens today's reading.
export const CurrentDevotional = ({book, onReadToday, darkMode}) => (
  <View style={styles.container}>
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={`${book.title} ${book.date}`}
      onPress={onReadToday}
      style={styles.coverWrapper}>
      {/* Shown at the cover's own proportions, uncropped. */}
      <Image
        source={getBookCoverSource(book.image)}
        style={[
          styles.cover,
          {height: COVER_WIDTH / getCoverAspectRatio(book.image)},
        ]}
      />
    </Pressable>

    <Text style={[styles.title, darkMode]}>{book.title}</Text>
    <Text style={[styles.year, darkMode]}>{book.date}</Text>

    <Pressable
      testID="read-today"
      accessibilityRole="button"
      onPress={onReadToday}
      style={({pressed}) => [styles.button, pressed && styles.buttonPressed]}>
      <Text style={styles.buttonText}>{READ_TODAY_LABEL}</Text>
    </Pressable>
  </View>
);

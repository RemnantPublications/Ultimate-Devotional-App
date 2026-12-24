import React from 'react';
import {View, Image, Pressable, Text} from 'react-native';

import {styles} from './styles';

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
      <Image source={{uri: book.image}} style={styles.cover} />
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

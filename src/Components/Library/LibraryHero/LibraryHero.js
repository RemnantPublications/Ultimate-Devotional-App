import React from 'react';
import {View, Text, Pressable, useWindowDimensions} from 'react-native';

import {CoverImage} from '../CoverImage/CoverImage';
import {DEVOTIONAL_COVER_RATIO, heroCoverWidth} from '../libraryTheme';

export const READ_LABEL = 'Read';

// The featured devotional: dark-green hero with the cover on the left and
// title, year, subtitle and a Read button on the right.
export const LibraryHero = ({
  book,
  heading,
  eyebrow,
  onRead,
  topInset = 0,
  colors,
}) => {
  const {width: screenWidth} = useWindowDimensions();
  const coverWidth = heroCoverWidth(screenWidth);
  const coverHeight = Math.round(coverWidth / DEVOTIONAL_COVER_RATIO);
  const titleSize = screenWidth >= 600 ? 44 : 34;

  return (
    <View
      testID="library-current"
      style={{
        backgroundColor: colors.hero,
        paddingTop: topInset + 20,
        paddingBottom: 28,
        paddingHorizontal: 24,
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
      }}>
      <Text
        accessibilityRole="header"
        style={{
          color: colors.heroText,
          fontSize: 20,
          fontWeight: '700',
          marginBottom: 20,
        }}>
        {heading}
      </Text>

      <View style={{flexDirection: 'row', alignItems: 'center'}}>
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={`${book.title} ${book.date}`}
          onPress={onRead}>
          <CoverImage
            cover={book.image}
            width={coverWidth}
            height={coverHeight}
            radius={12}
            backgroundColor={colors.hero}
          />
        </Pressable>

        <View style={{flex: 1, marginLeft: 22}}>
          {!!eyebrow && (
            <Text
              style={{
                color: colors.heroMuted,
                fontSize: 12,
                fontWeight: '700',
                letterSpacing: 1,
                textTransform: 'uppercase',
                marginBottom: 6,
              }}>
              {eyebrow}
            </Text>
          )}
          <Text
            numberOfLines={3}
            adjustsFontSizeToFit
            style={{
              color: colors.heroText,
              fontSize: titleSize,
              lineHeight: titleSize * 1.08,
              fontWeight: '800',
            }}>
            {book.title}
          </Text>
          <Text style={{color: colors.heroMuted, fontSize: 16, marginTop: 8}}>
            {book.date}
          </Text>
          {!!book.subtitle && (
            <Text
              style={{
                color: colors.heroText,
                opacity: 0.9,
                fontSize: 15,
                lineHeight: 21,
                marginTop: 12,
              }}>
              {book.subtitle}
            </Text>
          )}
          <Pressable
            testID="read-today"
            accessibilityRole="button"
            accessibilityLabel={`${READ_LABEL} ${book.title}`}
            onPress={onRead}
            style={({pressed}) => ({
              alignSelf: 'flex-start',
              marginTop: 20,
              backgroundColor: colors.heroButton,
              borderRadius: 24,
              paddingVertical: 11,
              paddingHorizontal: 30,
              opacity: pressed ? 0.85 : 1,
            })}>
            <Text
              style={{
                color: colors.heroButtonText,
                fontSize: 17,
                fontWeight: '700',
              }}>
              {READ_LABEL}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

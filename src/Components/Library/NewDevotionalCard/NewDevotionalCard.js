import React from 'react';
import {View, Text, Pressable, useWindowDimensions} from 'react-native';

import {CoverImage} from '../CoverImage/CoverImage';
import {DEVOTIONAL_COVER_RATIO} from '../libraryTheme';

export const EXPLORE_LABEL = 'Explore now';

// A devotional for a later year, shown in its own card so it can be read
// early. It opens on January 1.
export const NewDevotionalCard = ({book, year, heading, onOpen, colors}) => {
  const {width: screenWidth} = useWindowDimensions();
  const coverWidth = Math.round(
    Math.min(150, Math.max(96, screenWidth * 0.27)),
  );
  const coverHeight = Math.round(coverWidth / DEVOTIONAL_COVER_RATIO);

  return (
    <View
      testID={`library-upcoming-${year}`}
      style={{marginHorizontal: 24, marginTop: 26}}>
      <Text
        accessibilityRole="header"
        style={{color: colors.heading, fontSize: 20, fontWeight: '700'}}>
        {heading}
      </Text>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: 14,
          padding: 16,
          borderRadius: 20,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}>
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={`${book.title} ${book.date}`}
          onPress={onOpen}>
          <CoverImage
            cover={book.image}
            width={coverWidth}
            height={coverHeight}
            backgroundColor={colors.card}
          />
        </Pressable>

        <View style={{flex: 1, marginLeft: 18}}>
          <View
            style={{
              alignSelf: 'flex-start',
              backgroundColor: colors.badge,
              borderRadius: 10,
              paddingHorizontal: 9,
              paddingVertical: 3,
            }}>
            <Text
              style={{
                color: colors.badgeText,
                fontSize: 11,
                fontWeight: '800',
                letterSpacing: 0.8,
              }}>
              NEW DEVOTIONAL
            </Text>
          </View>
          <Text
            style={{
              color: colors.text,
              fontSize: 22,
              fontWeight: '800',
              marginTop: 8,
            }}>
            {book.title}
          </Text>
          {!!book.subtitle && (
            <Text style={{color: colors.muted, fontSize: 14, marginTop: 2}}>
              {book.subtitle}
            </Text>
          )}
          <Text
            style={{
              color: colors.muted,
              fontSize: 13,
              lineHeight: 18,
              marginTop: 8,
            }}>
            {`Explore it now. It becomes your daily devotional on January 1, ${year}.`}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${EXPLORE_LABEL} ${book.title}`}
            onPress={onOpen}
            style={({pressed}) => ({
              alignSelf: 'flex-start',
              marginTop: 12,
              backgroundColor: colors.accent,
              borderRadius: 20,
              paddingVertical: 8,
              paddingHorizontal: 18,
              opacity: pressed ? 0.85 : 1,
            })}>
            <Text
              style={{
                color: colors.badgeText,
                fontSize: 14,
                fontWeight: '700',
              }}>
              {EXPLORE_LABEL}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

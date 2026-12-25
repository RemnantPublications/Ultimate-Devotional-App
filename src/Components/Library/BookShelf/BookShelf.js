import React from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  useWindowDimensions,
} from 'react-native';

import {CoverImage} from '../CoverImage/CoverImage';
import {
  COVER_FRAME_RATIO,
  PAGE_PADDING,
  SHELF_GAP,
  shelfCoverWidth,
} from '../libraryTheme';

export const VIEW_ALL_LABEL = 'View all';
export const SHOW_LESS_LABEL = 'Show less';

const ShelfItem = ({item, width, showYear, onPress, colors}) => (
  <Pressable
    accessibilityRole="imagebutton"
    accessibilityLabel={showYear ? `${item.title} ${item.date}` : item.title}
    onPress={() => onPress(item)}
    style={{width}}>
    <CoverImage
      cover={item.image}
      width={width}
      height={Math.round(width / COVER_FRAME_RATIO)}
      radius={6}
      backgroundColor={colors.coverBackground}
    />
    <Text
      numberOfLines={2}
      style={{color: colors.text, fontSize: 15, marginTop: 10, lineHeight: 19}}>
      {item.title}
    </Text>
    {showYear && (
      <Text style={{color: colors.muted, fontSize: 14, marginTop: 2}}>
        {item.date}
      </Text>
    )}
  </Pressable>
);

// A titled row of books: a horizontal shelf with "View all", which opens
// the whole list as a grid ("Show less" returns to the shelf).
export const BookShelf = ({
  title,
  books,
  onPressBook,
  showYear = true,
  colors,
  testID,
}) => {
  const {width: screenWidth} = useWindowDimensions();
  const [expanded, setExpanded] = React.useState(false);
  const coverWidth = shelfCoverWidth(screenWidth);
  const canExpand = books.length > 3;

  return (
    <View testID={testID} style={{marginTop: 30}}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: PAGE_PADDING,
          marginBottom: 14,
        }}>
        <Text
          accessibilityRole="header"
          style={{color: colors.heading, fontSize: 20, fontWeight: '700'}}>
          {title}
        </Text>
        {canExpand && (
          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => setExpanded(value => !value)}>
            <Text
              style={{color: colors.accent, fontSize: 15, fontWeight: '600'}}>
              {expanded ? SHOW_LESS_LABEL : VIEW_ALL_LABEL}
            </Text>
          </Pressable>
        )}
      </View>

      {expanded ? (
        // Margins rather than gap, which this React Native version lacks.
        // The right padding is reduced by one gap to make room for the last
        // column's margin.
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            paddingLeft: PAGE_PADDING,
            paddingRight: PAGE_PADDING - SHELF_GAP,
          }}>
          {books.map(item => (
            <View
              key={item.title}
              style={{marginRight: SHELF_GAP, marginBottom: 22}}>
              <ShelfItem
                item={item}
                width={coverWidth}
                showYear={showYear}
                onPress={onPressBook}
                colors={colors}
              />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          horizontal
          data={books}
          keyExtractor={item => item.title}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{paddingHorizontal: PAGE_PADDING}}
          ItemSeparatorComponent={() => <View style={{width: SHELF_GAP}} />}
          renderItem={({item}) => (
            <ShelfItem
              item={item}
              width={coverWidth}
              showYear={showYear}
              onPress={onPressBook}
              colors={colors}
            />
          )}
        />
      )}
    </View>
  );
};

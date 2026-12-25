import React from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  LayoutAnimation,
  useWindowDimensions,
} from 'react-native';

import {CoverImage} from '../CoverImage/CoverImage';
import {
  DEVOTIONAL_COVER_RATIO,
  PAGE_PADDING,
  SHELF_GAP,
  gridLayout,
  shelfCoverWidth,
} from '../libraryTheme';

export const VIEW_ALL_LABEL = 'View all';
export const SHOW_LESS_LABEL = 'Show less';

const ShelfItem = ({item, width, frameRatio, showYear, onPress, colors}) => (
  <Pressable
    accessibilityRole="imagebutton"
    accessibilityLabel={showYear ? `${item.title} ${item.date}` : item.title}
    onPress={() => onPress(item)}
    style={{width}}>
    <CoverImage
      cover={item.image}
      width={width}
      height={Math.round(width / frameRatio)}
      radius={6}
      backgroundColor={colors.coverBackground}
    />
    <Text
      numberOfLines={2}
      style={{color: colors.text, fontSize: 15, marginTop: 8, lineHeight: 19}}>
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
// the whole list, in the same order, as a grid ("Show less" returns to
// the shelf).
export const BookShelf = ({
  title,
  books,
  onPressBook,
  showYear = true,
  frameRatio = DEVOTIONAL_COVER_RATIO,
  colors,
  testID,
}) => {
  const {width: screenWidth} = useWindowDimensions();
  const [expanded, setExpanded] = React.useState(false);
  const coverWidth = shelfCoverWidth(screenWidth);
  const grid = gridLayout(screenWidth);
  const canExpand = books.length > 3;

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(value => !value);
  };

  return (
    <View testID={testID} style={{marginTop: 26}}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: PAGE_PADDING,
          marginBottom: 12,
        }}>
        <Text
          accessibilityRole="header"
          style={{color: colors.heading, fontSize: 20, fontWeight: '700'}}>
          {title}
        </Text>
        {canExpand && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{expanded}}
            hitSlop={10}
            onPress={toggle}>
            <Text
              style={{color: colors.accent, fontSize: 15, fontWeight: '600'}}>
              {expanded ? SHOW_LESS_LABEL : VIEW_ALL_LABEL}
            </Text>
          </Pressable>
        )}
      </View>

      {expanded ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            paddingHorizontal: PAGE_PADDING,
          }}>
          {books.map((item, index) => (
            <View
              key={item.title}
              style={{
                marginRight:
                  index % grid.columns === grid.columns - 1 ? 0 : SHELF_GAP,
                marginBottom: 20,
              }}>
              <ShelfItem
                item={item}
                width={grid.itemWidth}
                frameRatio={frameRatio}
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
              frameRatio={frameRatio}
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

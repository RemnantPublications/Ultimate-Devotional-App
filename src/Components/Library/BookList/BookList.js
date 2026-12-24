import React from 'react';
import {useSelector} from 'react-redux';
import {View, FlatList, Image, Pressable, Text} from 'react-native';
import {heightPercentageToDP as hp} from 'react-native-responsive-screen';
import {styles} from './styles';
import {StackScreens} from '@constants/Constants';
import {bookDataHandler} from '@utils/bookDataHandler';
import {CalendarUtil} from '@constants/CalendarUtil'; // ⬅️ make sure this is imported

// currentYear: the local year (defaults to the device's current year).
// startDayIndex: the day a book opens on (for example 1, January 1, for
// an upcoming devotional). Without it the book opens on today's date.
// caption: optional short note under each book.
export const BookList = ({
  data,
  navigation,
  darkMode,
  currentYear = CalendarUtil.currentYear,
  startDayIndex,
  caption,
}) => {
  let selectedData;
  const isSubscribedReducer = useSelector(state => state.isSubscribedReducer);
  const isSubscriptionActive = isSubscribedReducer.subscribed;
  const isCouponActive = isSubscribedReducer.couponActive;
  const subscription = isCouponActive || isSubscriptionActive;

  const onPressHandler = item => {
    selectedData = bookDataHandler(item);
    navigateHandler();
  };

  const navigateHandler = () => {
    if (!subscription) {
      navigation.navigate(StackScreens.PaywallScreen);
    } else {
      navigation.navigate('Read', {
        bookData: selectedData,
        dayIndex: startDayIndex,
        searchRequestId: undefined,
      });
    }
  };

  return (
    <FlatList
      data={data}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={item => item.title}
      renderItem={({item}) => {
        const isFutureYear =
          parseInt(item.date, 10) > parseInt(currentYear, 10);

        return (
          <View style={styles.content}>
            <Pressable
              accessibilityRole="imagebutton"
              accessibilityLabel={`${item.title} ${item.date}`}
              onPress={() => onPressHandler(item.title)}
              style={styles.imgWrapper}>
              <View style={styles.imageContainer}>
                {/* 🔹 Only show ribbon for future devotionals */}
                {isFutureYear && (
                  <View style={styles.ribbon}>
                    <Text style={styles.ribbonText}>NEW DEVOTIONAL</Text>
                  </View>
                )}
                <Image source={{uri: item.image}} style={styles.bookImg} />
              </View>
            </Pressable>

            <View style={{height: hp('2%')}} />
            <Text style={[styles.bookTitle, darkMode]}>{item.title}</Text>
            <Text style={[styles.bookTitle, darkMode]}>{item.date}</Text>

            {!!caption && (
              <Text style={[styles.caption, darkMode]}>
                {typeof caption === 'function' ? caption(item) : caption}
              </Text>
            )}
          </View>
        );
      }}
    />
  );
};

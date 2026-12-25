import React from 'react';
//import IAP from 'react-native-iap';
import {useDispatch, useSelector} from 'react-redux';
import firestore from '@react-native-firebase/firestore';
import Purchases from 'react-native-purchases';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import {View, StatusBar, ScrollView} from 'react-native';

import Colors from '@styles/Colors';
import {useTheme} from '@theme/ThemeProvider';
import {couponExpired} from '@actions/action';
import {AuthContext} from '@navigation/authProvider';
import {bookDataHandler} from '@utils/bookDataHandler';
import {getLibrarySections, groupByYear} from '@utils/librarySections';
import {MIN_DAY_INDEX} from '@utils/dayToDate';
import {useLocalDateKey} from '@utils/useLocalDateKey';
import {useTopBarColor} from '@utils/topBarColor';
import {StackScreens, Title} from '@constants/Constants';
import {isSubscribed, isCouponActive} from '@actions/action';
//import {validReceiptPassword} from '../../constants/Constants';
import {CouponInfoModal} from '../Coupon/component/CouponInfoModal';
import {LibraryBooksData, EGWhiteData} from '@constants/LibraryBooksData';
import {
  COMMENTARY_COVER_RATIO,
  libraryColors,
} from '@components/Library/libraryTheme';
import {LibraryHero} from '@components/Library/LibraryHero/LibraryHero';
import {BookShelf} from '@components/Library/BookShelf/BookShelf';
import {NewDevotionalCard} from '@components/Library/NewDevotionalCard/NewDevotionalCard';

export const LibraryScreen = ({navigation}) => {
  // Recomputed when the local day changes, so the sections stay right
  // across midnight and New Year without restarting the app.
  const todayKey = useLocalDateKey();
  const currentYear = todayKey.slice(0, 4);

  const {current, upcoming, previous, isFallback} = React.useMemo(
    () => getLibrarySections(LibraryBooksData, currentYear),
    [currentYear],
  );
  const upcomingByYear = React.useMemo(() => groupByYear(upcoming), [upcoming]);

  const hasAccess = useSelector(
    state =>
      state.isSubscribedReducer.couponActive ||
      state.isSubscribedReducer.subscribed,
  );
  const {user} = React.useContext(AuthContext);
  const dispatch = useDispatch();
  const {colors, isDark} = useTheme();
  const isCouponExpire = useSelector(
    state => state.isSubscribedReducer.couponExpired,
  );
  const firestoreUserRef = firestore().collection('users').doc(user?.email);

  // The featured devotional's theme colors the Library (hero, top safe
  // area, accents and the Library tab). It follows the sections, so it
  // changes on January 1 with the featured book.
  const palette = libraryColors(isDark, current[0]?.theme);

  // Only the Library tab's selected color; other tabs keep theirs.
  React.useEffect(() => {
    navigation.setOptions?.({tabBarActiveTintColor: palette.accent});
  }, [navigation, palette.accent]);
  const isFocused = useIsFocused();

  // While the Library shows, the top safe area (iOS) and status bar
  // (Android) match the green hero, with white icons. Leaving the Library
  // restores the usual color.
  useTopBarColor(palette.hero);

  let selectedData;
  const onPressHandler = item => {
    selectedData = bookDataHandler(item);
    navigateHandler();
  };
  const navigateHandler = () => {
    navigation.navigate(StackScreens.EGWhiteScreen, {
      bookData: selectedData,
    });
  };

  // Opens the Read tab on its default book (this year's devotional) at
  // today's date. No book is pinned, so on January 1 the Read tab moves to
  // the new year's devotional by itself. Same access rule as the covers.
  const onReadToday = () => {
    if (!hasAccess) {
      navigation.navigate(StackScreens.PaywallScreen);
      return;
    }
    navigation.navigate('Read', {
      bookData: undefined,
      dayIndex: undefined,
      searchRequestId: `today-${Date.now()}`,
    });
  };

  // Opens a devotional in the Read tab: on today's date, or on
  // startDayIndex (January 1 for an upcoming book). Without a
  // subscription or coupon the paywall opens, as before.
  const openBook = (item, startDayIndex) => {
    if (!hasAccess) {
      navigation.navigate(StackScreens.PaywallScreen);
      return;
    }
    navigation.navigate('Read', {
      bookData: bookDataHandler(item.title),
      dayIndex: startDayIndex,
      searchRequestId: undefined,
    });
  };

  const isSubscriptionActive = React.useCallback(async () => {
    try {
      const customerInfo = await Purchases.getCustomerInfo();
      const isUserSubscribed =
        Object.values(customerInfo.entitlements.active).length > 0;

      dispatch(isSubscribed(isUserSubscribed));
    } catch (error) {
      console.error('Error checking subscription status:', error);
      dispatch(isSubscribed(false));
    }
  }, [dispatch]);

  // NOTE: Check if any coupon is active.
  const checkIfCouponActive = React.useCallback(async () => {
    const firebaseUserData = await firestoreUserRef.get();

    if (firebaseUserData._data === undefined) {
      dispatch(isCouponActive(false));
    } else {
      dispatch(isCouponActive(firebaseUserData._data.activeCoupon));
    }
  }, [dispatch, firestoreUserRef]);

  // NOTE: Check if coupon duratioin is expired
  const checkCouponExpired = React.useCallback(async () => {
    const firebaseUserData = await firestoreUserRef.get();
    const couponExpireTimeStamp = await firebaseUserData._data.couponExpireDate; // NOTE: firebase timestamp object
    const currentDate = new Date();
    const expireDate = new Date(couponExpireTimeStamp.seconds * 1000); // NOTE: timestamp seconds converted to milliseconds

    if (expireDate && expireDate < currentDate) {
      // NOTE: for expire dialogue modal
      dispatch(couponExpired(true));

      // NOTE: if coupon expired
      await firestore().collection('users').doc(user?.email).update({
        activeCoupon: false,
        couponClaimedDate: '',
        couponExpireDate: '',
      });
    }
  }, [dispatch, firestoreUserRef, user]);

  // React.useEffect(() => {
  //   isSubscriptionActive();
  // }, [isSubscriptionActive]);

  useFocusEffect(
    React.useCallback(() => {
      isSubscriptionActive();
      checkIfCouponActive();
      checkCouponExpired();
    }, [checkIfCouponActive, checkCouponExpired, isSubscriptionActive]),
  );

  const closeExpireModal = () => {
    dispatch(couponExpired(false));
  };

  return (
    <View style={{flex: 1, backgroundColor: palette.page}}>
      <ScrollView
        scrollEventThrottle={16}
        alwaysBounceVertical={false}
        bounces={false}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{paddingBottom: 32}}>
        {current.length > 0 && (
          <LibraryHero
            book={current[0]}
            heading={Title.Library}
            eyebrow={isFallback ? Title.LatestDevotional : undefined}
            onRead={onReadToday}
            colors={palette}
          />
        )}

        {current.length > 1 && (
          <BookShelf
            title={`${Title.AlsoFor} ${currentYear}`}
            books={current.slice(1)}
            onPressBook={item => openBook(item)}
            colors={palette}
          />
        )}

        {upcomingByYear.map(group =>
          group.books.map(book => (
            <NewDevotionalCard
              key={book.title}
              book={book}
              year={group.year}
              heading={`${Title.NewFor} ${group.year}`}
              onOpen={() => openBook(book, MIN_DAY_INDEX)}
              colors={palette}
            />
          )),
        )}

        {previous.length > 0 && (
          // Keyed by year so the row starts at the newest book again after
          // New Year, instead of keeping its old scroll position.
          <BookShelf
            key={`previous-${currentYear}`}
            testID="library-previous"
            title={Title.PreviousYears}
            books={previous}
            onPressBook={item => openBook(item)}
            colors={palette}
          />
        )}

        <BookShelf
          testID="library-egwhite"
          title={Title.EGWhiteCommentary}
          books={EGWhiteData}
          onPressBook={item => onPressHandler(item.title)}
          showYear={false}
          frameRatio={COMMENTARY_COVER_RATIO}
          colors={palette}
        />
      </ScrollView>
      <StatusBar
        backgroundColor={
          isFocused
            ? palette.hero
            : isDark
            ? colors.background
            : Colors.themeBlue
        }
        barStyle="light-content"
      />

      <CouponInfoModal
        expire={true}
        closeModal={closeExpireModal}
        modalVisible={isCouponExpire}
        description={'Coupon Expired'}
      />
    </View>
  );
};

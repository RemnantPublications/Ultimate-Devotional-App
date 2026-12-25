import React from 'react';
//import IAP from 'react-native-iap';
import {useDispatch, useSelector} from 'react-redux';
import firestore from '@react-native-firebase/firestore';
import Purchases from 'react-native-purchases';
import {useFocusEffect} from '@react-navigation/native';
import {
  View,
  Image,
  // Platform,
  Pressable,
  StatusBar,
  ScrollView,
} from 'react-native';

import {styles} from './styles';
import Global from '@styles/Global';
import Colors from '@styles/Colors';
import {useTheme} from '@theme/ThemeProvider';
import {couponExpired} from '@actions/action';
import {AuthContext} from '@navigation/authProvider';
import {bookDataHandler} from '@utils/bookDataHandler';
import {getLibrarySections, groupByYear} from '@utils/librarySections';
import {MIN_DAY_INDEX} from '@utils/dayToDate';
import {useLocalDateKey} from '@utils/useLocalDateKey';
import {CurrentDevotional} from '@components/Library/CurrentDevotional/CurrentDevotional';
import {StackScreens, Title} from '@constants/Constants';
import {isSubscribed, isCouponActive} from '@actions/action';
import {BookList} from '@components/Library/BookList/BookList';
//import {validReceiptPassword} from '../../constants/Constants';
import {CouponInfoModal} from '../Coupon/component/CouponInfoModal';
import {TitleBanner} from '@components/Library/TitleBanner/TitleBanner';
import {LibraryBooksData, EGWhiteData} from '@constants/LibraryBooksData';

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

  const darkMode = {
    background: {
      backgroundColor: colors.background,
    },
    text: {
      color: colors.text,
    },
  };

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
    <View style={[Global.container, darkMode.background]}>
      <ScrollView
        scrollEventThrottle={16}
        alwaysBounceVertical={false}
        bounces={false}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}>
        {current.length > 0 && (
          <View testID="library-current">
            <TitleBanner
              title={
                isFallback ? Title.LatestDevotional : Title.CurrentDevotional
              }
            />
            <CurrentDevotional
              book={current[0]}
              onReadToday={onReadToday}
              darkMode={darkMode.text}
            />
            {current.length > 1 && (
              <BookList
                data={current.slice(1)}
                navigation={navigation}
                darkMode={darkMode.text}
                currentYear={currentYear}
              />
            )}
          </View>
        )}

        {upcomingByYear.map(group => (
          <View key={group.year} testID={`library-upcoming-${group.year}`}>
            <TitleBanner title={`${Title.NewFor} ${group.year}`} />
            <View style={styles.centeredRow}>
              <BookList
                data={group.books}
                navigation={navigation}
                darkMode={darkMode.text}
                currentYear={currentYear}
                startDayIndex={MIN_DAY_INDEX}
                fitCover
                caption={`Explore it now. It becomes your daily devotional on January 1, ${group.year}.`}
              />
            </View>
          </View>
        ))}

        {previous.length > 0 && (
          <View testID="library-previous">
            <TitleBanner title={Title.PreviousYear} />
            {/* Keyed by year so the row starts at the newest book again
                after New Year, instead of keeping its old scroll position. */}
            <BookList
              key={`previous-${currentYear}`}
              data={previous}
              navigation={navigation}
              darkMode={darkMode.text}
              currentYear={currentYear}
            />
          </View>
        )}

        <TitleBanner title={Title.EGWhite} />
        <View style={styles.commentaryContent}>
          {EGWhiteData.map((item, id) => (
            <Pressable
              key={id}
              style={styles.bookSection}
              onPress={() => onPressHandler(item.title)}>
              <Image source={{uri: item.image}} style={styles.bookImg} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <StatusBar
        backgroundColor={isDark ? colors.background : Colors.themeBlue}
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

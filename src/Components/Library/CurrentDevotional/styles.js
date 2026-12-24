import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Colors from '../../../Styles/Colors';

export const styles = {
  container: {
    alignItems: 'center',
    paddingTop: hp('2.5%'),
    paddingBottom: hp('1%'),
  },
  coverWrapper: {
    borderRadius: 10,
    elevation: 4,
    shadowColor: Colors.black,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: {width: 0, height: 3},
  },
  cover: {
    resizeMode: 'cover',
    width: wp('50%'),
    height: wp('50%') / 0.66,
    borderRadius: 10,
  },
  title: {
    marginTop: hp('2%'),
    textAlign: 'center',
    fontSize: wp('5%'),
    fontWeight: 'bold',
  },
  year: {
    marginTop: 2,
    textAlign: 'center',
    fontSize: wp('3.8%'),
  },
  button: {
    marginTop: hp('2%'),
    backgroundColor: Colors.themeBlue,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 28,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
};

import {Alert} from 'react-native';
import storage from '@react-native-firebase/storage';
import crashlytics from '@react-native-firebase/crashlytics';
import TrackPlayer, {
  State,
  Capability,
  AppKilledPlaybackBehavior,
} from 'react-native-track-player';

import {delay} from './delayHelpers';
import {BookTitles, AudioDir} from '../constants/Books';
import {getBookCoverSource, isBundledCoverKey} from './bookCoverSource';

let isPlayerSetup = false;

export const setupPlayer = async () => {
  if (!isPlayerSetup) {
    await TrackPlayer.setupPlayer({});
    isPlayerSetup = true;
  }
  crashlytics().log('SetupPlayer Helper.');

  await TrackPlayer.updateOptions({
    android: {
      appKilledPlaybackBehavior: AppKilledPlaybackBehavior.ContinuePlayback,
    },
    capabilities: [Capability.Play, Capability.Pause, Capability.Stop],
    compactCapabilities: [Capability.Play, Capability.Pause],
  });
};

export const addTracks = async (
  bookTitle,
  date,
  audioLoadingHandler,
  chapterTitle,
  bookCover,
) => {
  try {
    crashlytics().log('Add Tracks Helper.');
    audioLoadingHandler(true);
    //Note: getBookPath from firebase storage
    const firebasePath = getBookRef(bookTitle, date);
    const storageRef = storage().ref(firebasePath);

    const urlRef = await storageRef.getDownloadURL().then(
      url => {
        crashlytics().log('Get audio url from Firebase.');
        return url;
      },
      error => {
        crashlytics().log('Erro fetching url from Firebase.');
        Alert.alert('No audio file found.');
      },
    );

    let currentTrack;
    if (urlRef) {
      await TrackPlayer.add({
        id: 1,
        title: `${chapterTitle}`,
        artist: `${bookTitle}`,
        // Bundled covers have no URL; pass the bundled image instead.
        artwork: isBundledCoverKey(bookCover)
          ? getBookCoverSource(bookCover)
          : `${bookCover}`,
        url: urlRef,
      });
      crashlytics().log('Add Tracks if url is fetched.');

      currentTrack = await TrackPlayer.getActiveTrack();
    }

    if (currentTrack !== null) {
      await TrackPlayer.play();
      delay(() => audioLoadingHandler(false), 4500);
    }
  } catch (err) {
    crashlytics().recordError('Add Tracks Helper.', err);
    Alert.alert('Error playing audio.');
  } finally {
    audioLoadingHandler(false);
  }
};

export const handlePlayPause = async playbackState => {
  const currentTrack = await TrackPlayer.getActiveTrack();

  if (currentTrack !== null) {
    if (playbackState === State.Paused) {
      await TrackPlayer.play();
      crashlytics().log('Play Tracks');
    } else {
      await TrackPlayer.pause();
      crashlytics().log('Pause Tracks.');
    }
  }
};

export const handleStopPlayer = async () => {
  try {
    await TrackPlayer.pause();
    await TrackPlayer.reset();
    // await TrackPlayer.stop();
    // await TrackPlayer.destroy();
  } catch (err) {}
};

const getBookRef = (bookTitle, date) => {
  let audioDirectory;
  // let bookDirectory;
  if (bookTitle === BookTitles.Bridegroom) {
    // bookDirectory = fetchAudioBooks.BrideGroom;
    audioDirectory = AudioDir.Bridegroom;
  } else if (bookTitle === BookTitles.ItFinished) {
    // bookDirectory = fetchAudioBooks.ItFinished;
    audioDirectory = AudioDir.ItFinished;
  } else if (bookTitle === BookTitles.JourneyPromised) {
    // bookDirectory = fetchAudioBooks.JourneyPromised;
    audioDirectory = AudioDir.JourneyPromised;
  } else if (bookTitle === BookTitles.WeWantKing) {
    // bookDirectory = fetchAudioBooks.WeWantKing;
    audioDirectory = AudioDir.WeWantKing;
  } else if (bookTitle === BookTitles.IntoWorld) {
    // bookDirectory = fetchAudioBooks.IntoWorld;
    audioDirectory = AudioDir.IntoWorld;
  } else if (bookTitle === BookTitles.IntoWorld) {
    // bookDirectory = fetchAudioBooks.IntoWorld;
    audioDirectory = AudioDir.IntoWorld;
  } else if (bookTitle === BookTitles.GodSaid) {
    // bookDirectory = fetchAudioBooks.GodSaid;
    audioDirectory = AudioDir.GodSaid;
  } else if (bookTitle === BookTitles.ThinkBigger) {
    audioDirectory = AudioDir.ThinkBigger;
  }
  const todayDate = date;

  // return `Devotional_Audio/${bookDirectory}/${audioDirectory}-${todayDate}.mp3`;
  crashlytics().log('Get book folder ref helper.');
  return `${audioDirectory}/${audioDirectory}-${todayDate}.mp3`;
};

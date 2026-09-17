import React from 'react';
import {useSelector} from 'react-redux';
import {
  Text,
  View,
  FlatList,
  TextInput,
  TouchableOpacity,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import styles from './styles';
import {AuthContext} from '@navigation/authProvider';
import {useSearchHistory} from '@utils/useSearchHistory';
import {useTheme} from '@theme/ThemeProvider';
import {LibraryBooksData} from '@constants/LibraryBooksData';
import {bookDataHandler} from '@utils/bookDataHandler';
import {StackScreens} from '@constants/Constants';
import {
  createSearchIndex,
  normalizeSearchText,
  searchDevotionals,
} from '@utils/devotionalSearch';

const books = LibraryBooksData.map(book => ({
  id: book.title,
  title: book.title,
  data: bookDataHandler(book.title).data,
}));
const searchIndex = createSearchIndex(books);

const MatchingText = ({text, phrase, style}) => {
  const parts = [];
  const lower = text.toLowerCase();
  const needle = phrase.toLowerCase();
  let cursor = 0;
  let match = needle ? lower.indexOf(needle) : -1;
  while (match !== -1) {
    parts.push(text.slice(cursor, match));
    parts.push(
      <Text key={match} style={styles.match}>
        {text.slice(match, match + needle.length)}
      </Text>,
    );
    cursor = match + needle.length;
    match = lower.indexOf(needle, cursor);
  }
  parts.push(text.slice(cursor));
  return <Text style={style}>{parts}</Text>;
};

export const SearchScreen = ({navigation}) => {
  const {colors} = useTheme();
  const {user} = React.useContext(AuthContext);
  const {history, rememberSearch, removeSearch, clearHistory} =
    useSearchHistory(user?.uid);
  const {subscribed, couponActive} = useSelector(
    state => state.isSubscribedReducer,
  );
  const [query, setQuery] = React.useState('');
  const [phrase, setPhrase] = React.useState('');
  const [bookId, setBookId] = React.useState('');
  const [showBooks, setShowBooks] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setPhrase(normalizeSearchText(query)), 200);
    return () => clearTimeout(timer);
  }, [query]);

  const results = React.useMemo(
    () => searchDevotionals(searchIndex, phrase, bookId),
    [phrase, bookId],
  );
  const textStyle = {color: colors.text};
  const backgroundStyle = {backgroundColor: colors.background};

  const openResult = item => {
    rememberSearch(phrase);
    if (!subscribed && !couponActive) {
      navigation.navigate(StackScreens.PaywallScreen);
      return;
    }
    navigation.navigate(StackScreens.Read, {
      bookData: bookDataHandler(item.bookTitle),
      dayIndex: item.dayIndex,
      searchRequestId: Date.now(),
    });
  };

  return (
    <View style={[styles.container, backgroundStyle]}>
      <Text style={[styles.heading, textStyle]}>Search</Text>
      <View style={[styles.searchBar, {backgroundColor: colors.content}]}>
        <Icon name="search" size={21} color={colors.text} />
        <TextInput
          accessibilityLabel="Search devotional text"
          style={[styles.search, textStyle]}
          placeholder="Search a word or phrase"
          placeholderTextColor={colors.text}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => {
            setPhrase(normalizeSearchText(query));
            rememberSearch(query);
          }}
        />
        {!!query && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            style={styles.clear}
            onPress={() => setQuery('')}>
            <Icon name="close" size={18} color={colors.text} />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.filterRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Filter by devotional book"
          onPress={() => setShowBooks(true)}
          style={styles.filter}>
          <Text numberOfLines={1} style={[styles.filterLabel, textStyle]}>
            {bookId || 'All Devotionals'}
          </Text>
          <Icon name="keyboard-arrow-down" size={20} color={colors.text} />
        </TouchableOpacity>
        {!!phrase && (
          <Text style={[styles.summary, textStyle]}>
            {results.length} {results.length === 1 ? 'result' : 'results'}
          </Text>
        )}
      </View>
      <FlatList
        data={results}
        contentContainerStyle={results.length ? undefined : styles.emptyList}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyExtractor={item => item.id}
        renderItem={({item}) => (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => openResult(item)}
            style={[styles.result, {backgroundColor: colors.content}]}>
            <Text style={[styles.bookLabel, textStyle]}>{item.bookTitle}</Text>
            <View style={styles.resultHeading}>
              <View style={styles.resultTitle}>
                <MatchingText
                  text={item.title}
                  phrase={phrase}
                  style={[styles.title, textStyle]}
                />
              </View>
              <Icon name="chevron-right" size={22} color={colors.text} />
            </View>
            <Text style={[styles.metadata, textStyle]}>{item.date}</Text>
            {item.excerpt !== item.title && (
              <View style={styles.excerptContainer}>
                <MatchingText
                  text={item.excerpt}
                  phrase={phrase}
                  style={[styles.excerpt, textStyle]}
                />
              </View>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          !phrase && history.length > 0 ? (
            <View style={styles.history}>
              <View style={styles.historyHeader}>
                <Text style={[styles.historyTitle, textStyle]}>
                  Recent searches
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Clear search history"
                  style={styles.historyClear}
                  onPress={clearHistory}>
                  <Text style={textStyle}>Clear all</Text>
                </TouchableOpacity>
              </View>
              {history.map(term => (
                <View key={term} style={styles.historyRow}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Search for ${term}`}
                    style={styles.historyTerm}
                    onPress={() => {
                      setQuery(term);
                      setPhrase(term);
                      rememberSearch(term);
                    }}>
                    <Icon name="history" size={20} color={colors.text} />
                    <Text
                      numberOfLines={1}
                      style={[styles.historyText, textStyle]}>
                      {term}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${term} from history`}
                    style={styles.clear}
                    onPress={() => removeSearch(term)}>
                    <Icon name="close" size={18} color={colors.text} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.empty}>
              <View
                style={[styles.emptyIcon, {backgroundColor: colors.content}]}>
                <Icon
                  name={phrase ? 'search-off' : 'menu-book'}
                  size={28}
                  color={colors.text}
                />
              </View>
              <Text style={[styles.emptyTitle, textStyle]}>
                {phrase ? 'No matches found' : 'Find a devotional'}
              </Text>
              <Text style={[styles.emptyHint, textStyle]}>
                {phrase
                  ? 'Try fewer words or another book.'
                  : 'Enter a word or an exact phrase.'}
              </Text>
            </View>
          )
        }
      />
      <Modal
        visible={showBooks}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBooks(false)}>
        <View style={styles.overlay}>
          <Pressable
            style={styles.backdrop}
            accessibilityRole="button"
            accessibilityLabel="Close book filter"
            onPress={() => setShowBooks(false)}
          />
          <View
            style={[styles.modal, backgroundStyle]}
            accessibilityViewIsModal>
            <Text style={[styles.modalTitle, textStyle]}>
              Choose a devotional
            </Text>
            <ScrollView>
              {['', ...books.map(book => book.id)].map(id => (
                <TouchableOpacity
                  key={id || 'all'}
                  accessibilityRole="button"
                  accessibilityState={{selected: id === bookId}}
                  style={styles.option}
                  onPress={() => {
                    setBookId(id);
                    setShowBooks(false);
                  }}>
                  <Text style={textStyle}>
                    {id === bookId ? '✓ ' : ''}
                    {id || 'All Devotionals'}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.cancelButton}
              onPress={() => setShowBooks(false)}>
              <Text style={styles.cancelLabel}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

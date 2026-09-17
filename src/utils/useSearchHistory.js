import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {normalizeSearchText} from './devotionalSearch';

// Serialize writes so quick removals cannot be overwritten by an older save.
let storageQueue = Promise.resolve();

export const useSearchHistory = userId => {
  const key = `devotional-search-history:${userId || 'guest'}`;
  const [saved, setSaved] = React.useState({key: null, items: []});
  const current = React.useRef({key: null, items: []});

  React.useEffect(() => {
    let active = true;
    current.current = {key: null, items: []};
    storageQueue
      .then(() => AsyncStorage.getItem(key))
      .then(value => {
        const parsed = value ? JSON.parse(value) : [];
        const items = Array.isArray(parsed)
          ? parsed
              .filter(item => typeof item === 'string' && item.trim())
              .slice(0, 10)
          : [];
        if (active) {
          current.current = {key, items};
          setSaved({key, items});
        }
      })
      .catch(() => {
        if (active) {
          current.current = {key, items: []};
          setSaved({key, items: []});
        }
      });
    return () => {
      active = false;
    };
  }, [key]);

  const update = transform => {
    if (current.current.key !== key) {
      return;
    }
    const items = transform(current.current.items);
    current.current = {key, items};
    setSaved({key, items});
    storageQueue = storageQueue
      .then(() => AsyncStorage.setItem(key, JSON.stringify(items)))
      .catch(error => console.warn('Could not save search history:', error));
  };

  return {
    history: saved.key === key ? saved.items : [],
    rememberSearch: query => {
      const phrase = normalizeSearchText(query);
      if (phrase) {
        update(items =>
          [
            phrase,
            ...items.filter(
              item => item.toLowerCase() !== phrase.toLowerCase(),
            ),
          ].slice(0, 10),
        );
      }
    },
    removeSearch: query =>
      update(items => items.filter(item => item !== query)),
    clearHistory: () => update(() => []),
  };
};

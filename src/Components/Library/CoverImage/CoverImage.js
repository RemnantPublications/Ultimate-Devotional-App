import React from 'react';
import {Image, View} from 'react-native';

import {getBookCoverSource} from '@utils/bookCoverSource';

// Width / height of covers that load from a URL, once measured.
const measuredRatios = new Map();

const assetRatio = source => {
  if (typeof source !== 'number') {
    return null;
  }
  const asset = Image.resolveAssetSource(source);
  return asset?.width > 0 && asset?.height > 0
    ? asset.width / asset.height
    : null;
};

const useCoverRatio = source => {
  const uri = typeof source === 'object' ? source?.uri : undefined;
  const known = assetRatio(source) ?? (uri ? measuredRatios.get(uri) : null);
  const [ratio, setRatio] = React.useState(known);

  React.useEffect(() => {
    setRatio(known);
    if (known || !uri) {
      return undefined;
    }
    let active = true;
    Image.getSize(
      uri,
      (width, height) => {
        if (width > 0 && height > 0) {
          measuredRatios.set(uri, width / height);
          if (active) {
            setRatio(width / height);
          }
        }
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [uri, known]);

  return ratio;
};

// A book cover shown whole, at its own proportions, inside a frame of
// the given size: never stretched, squashed or cropped. Covers sit on the
// bottom of the frame so a row of books lines up. Until a cover's size is
// known it is drawn with resizeMode "contain" in the full frame.
export const CoverImage = ({
  cover,
  width,
  height,
  radius = 8,
  backgroundColor,
  testID,
}) => {
  const source = getBookCoverSource(cover);
  const ratio = useCoverRatio(source);

  let coverWidth = width;
  let coverHeight = height;
  if (ratio) {
    if (ratio > width / height) {
      coverHeight = Math.round(width / ratio);
    } else {
      coverWidth = Math.round(height * ratio);
    }
  }

  return (
    <View
      style={{
        width,
        height,
        alignItems: 'center',
        justifyContent: 'flex-end',
      }}>
      <View
        style={{
          width: coverWidth,
          height: coverHeight,
          borderRadius: radius,
          backgroundColor,
          elevation: 3,
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 6,
          shadowOffset: {width: 0, height: 3},
        }}>
        <Image
          testID={testID}
          source={source}
          resizeMode="contain"
          style={{width: coverWidth, height: coverHeight, borderRadius: radius}}
        />
      </View>
    </View>
  );
};

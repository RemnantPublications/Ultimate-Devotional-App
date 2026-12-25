import React from 'react';
import renderer, {act} from 'react-test-renderer';

jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({colors: {background: '#fff', text: '#000'}}),
}));

const {
  ConfirmBox,
  LOGOUT_DESCRIPTION,
  DELETE_PRAYER_DESCRIPTION,
} = require('../src/Components/ConfirmBox/confirmBox');

const textOf = props => {
  let tree;
  act(() => {
    tree = renderer.create(
      <ConfirmBox visible pressHandler={() => {}} title="Logout" {...props} />,
    );
  });
  return tree.root
    .findAll(n => typeof n.props.children === 'string')
    .map(n => n.props.children)
    .join(' ');
};

test('sign-out text: highlights sync, prayers and bookmarks stay on the device', () => {
  expect(LOGOUT_DESCRIPTION).toMatch(/highlights are saved to your account/);
  expect(LOGOUT_DESCRIPTION).toMatch(
    /prayers and bookmarks are saved only on this/,
  );
  const text = textOf({});
  expect(text).toContain(LOGOUT_DESCRIPTION);
  expect(text).not.toMatch(/synced to your account across multiple/);
});

test('delete-prayer text says the prayer is device-only and unrecoverable', () => {
  expect(DELETE_PRAYER_DESCRIPTION).toMatch(/only on this device/);
  expect(DELETE_PRAYER_DESCRIPTION).toMatch(/cannot be/);
  expect(textOf({description: DELETE_PRAYER_DESCRIPTION})).toContain(
    DELETE_PRAYER_DESCRIPTION,
  );
});

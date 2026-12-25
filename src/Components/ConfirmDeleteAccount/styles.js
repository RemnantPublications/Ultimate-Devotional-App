import Colors from '../../Styles/Colors';

export const styles = {
  confirmModal: {
    flex: 1,
    backgroundColor: Colors.transparent,
    justifyContent: 'center',
  },
  modalView: {
    backgroundColor: Colors.white,
    padding: 30,
    marginHorizontal: 30,
    borderRadius: 15,
    maxHeight: '90%',
  },
  descScroll: {
    flexGrow: 0,
  },
  buttonTitleText: {
    fontWeight: 'bold',
    fontSize: 18,
  },
  confirmDesc: {
    marginVertical: 15,
    paddingRight: 13,
  },
  confirmDescText: {
    color: Colors.gray800,
    fontSize: 16,
    letterSpacing: 0.8,
  },
  confirmButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionText: {
    marginLeft: 25,
    fontSize: 16,
    color: Colors.red,
    textTransform: 'capitalize',
  },
  cancelText: {
    fontSize: 16,
    color: Colors.themeBlue,
  },
  notice: {
    marginTop: 12,
  },
  linkText: {
    marginTop: 8,
    fontSize: 16,
    color: Colors.themeBlue,
    textDecorationLine: 'underline',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    marginTop: 2,
    marginRight: 10,
    borderWidth: 2,
    borderRadius: 4,
    borderColor: Colors.themeBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.themeBlue,
  },
  checkboxMark: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    flex: 1,
  },
  busyText: {
    marginLeft: 10,
    fontSize: 16,
    color: Colors.gray800,
  },
};

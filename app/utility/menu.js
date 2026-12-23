import { ActionSheetIOS, Alert, Platform } from 'react-native'

// iOS action sheet (an alert elsewhere). A Cancel button is added at the end.
export const showMenu = ({ title, message, options, destructiveIndex, onSelect }) => {
  const all = [...options, 'Cancel']
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { title, message, options: all, cancelButtonIndex: all.length - 1, destructiveButtonIndex: destructiveIndex },
      (index) => index < options.length && onSelect(index),
    )
  } else {
    Alert.alert(title, message, [
      ...options.map((text, index) => ({ text, onPress: () => onSelect(index) })),
      { text: 'Cancel', style: 'cancel' },
    ])
  }
}

// One-line text prompt (iOS). Calls onSubmit with the trimmed text when it isn't empty.
export const promptText = ({ title, message, defaultValue = '', submitLabel = 'Save', onSubmit }) => {
  Alert.prompt(
    title,
    message,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: submitLabel, onPress: (text) => text?.trim() && onSubmit(text.trim()) },
    ],
    'plain-text',
    defaultValue,
  )
}

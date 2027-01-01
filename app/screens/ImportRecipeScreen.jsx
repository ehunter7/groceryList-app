import React, { useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { FileDown } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { Textarea } from '@/components/ui/textarea'
import { useThemeColors } from '@/lib/theme'
import Screen from '../components/Screen'
import route from '../navigation/route'
import { ImportError, importRecipe } from '../recipes/importRecipe'

// Paste a recipe link or a recipe's text. What's found opens in the recipe form to check;
// nothing is saved until then.
function ImportRecipeScreen({ navigation }) {
  const colors = useThemeColors()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleImport = async () => {
    setBusy(true)
    setError('')
    try {
      const draft = await importRecipe(text)
      // The sheet may have been closed while the page was loading.
      if (navigation.isFocused()) navigation.navigate(route.RECIPE_EDIT, { draft })
    } catch (problem) {
      setError(problem instanceof ImportError ? problem.message : "Couldn't read that recipe. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen edges={[]}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-4 px-4 pb-10 pt-4"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <Text className="text-sm text-muted-foreground">
            Paste a link to a recipe or Instagram post, or the recipe's text from a website, message or note. You can check and change
            everything before it's saved.
          </Text>
          <Textarea
            value={text}
            onChangeText={(value) => {
              setText(value)
              setError('')
            }}
            editable={!busy}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://… or recipe text"
            placeholderTextColor={colors.mutedForeground}
            accessibilityLabel="Recipe link or text"
            numberOfLines={12}
            className="max-h-72 min-h-40"
          />
          {error ? (
            <View className="rounded-lg border border-destructive/40 bg-destructive/5 p-3">
              <Text className="text-sm text-destructive">{error}</Text>
            </View>
          ) : null}
          <Button onPress={handleImport} disabled={busy || !text.trim()}>
            {busy ? (
              <ActivityIndicator size="small" color={colors.primaryForeground} />
            ) : (
              <Icon as={FileDown} size={16} />
            )}
            <Text>{busy ? 'Reading recipe…' : 'Get recipe'}</Text>
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

export default ImportRecipeScreen

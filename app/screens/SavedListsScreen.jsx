import React from 'react'
import { ActivityIndicator, Alert, FlatList, Pressable, View } from 'react-native'
import { Bookmark, Plus } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'
import savedListsApi from '../api/savedLists'
import Screen from '../components/Screen'
import { useGroceries } from '../groceries/GroceryContext'
import { useAddToList } from '../groceries/useAddToList'
import route from '../navigation/route'
import { useSpace } from '../spaces/SpaceContext'
import { normalizeName } from '../utility/groceryCategories'
import { promptText } from '../utility/menu'

// The space's saved lists: add a whole one to the grocery list with one tap, open one to
// pick or edit items, or save what's on the grocery list now as a new one.
function SavedListsScreen({ navigation }) {
  const colors = useThemeColors()
  const { spaceId } = useSpace()
  const { items, savedLists } = useGroceries()
  const addToList = useAddToList()
  const waiting = new Set(items.filter((item) => !item.checked).map((item) => normalizeName(item.name)))

  const create = (names) =>
    promptText({
      title: names.length ? 'Save this list' : 'New saved list',
      message: names.length
        ? `Saves all ${names.length} item${names.length === 1 ? '' : 's'} on your grocery list, checked or not. You can edit them next.`
        : 'Give it a name, like Weekly basics.',
      onSubmit: (name) =>
        savedListsApi
          .createSavedList(spaceId, name, names)
          .then((ref) => navigation.navigate(route.SAVED_LIST, { id: ref.id }))
          .catch(() => Alert.alert('Could not save the list', 'Check your connection and try again.')),
    })

  const header = (
    <View className="gap-2 pb-4">
      {items.length ? (
        <Button onPress={() => create(items.map((item) => item.name))}>
          <Icon as={Bookmark} size={16} className="text-primary-foreground" />
          <Text>Save my current list</Text>
        </Button>
      ) : null}
      <Button variant="outline" onPress={() => create([])}>
        <Icon as={Plus} size={16} />
        <Text>New empty list</Text>
      </Button>
    </View>
  )

  const empty =
    savedLists === null ? (
      <ActivityIndicator className="mt-16" color={colors.mutedForeground} />
    ) : (
      <View className="mt-4 items-center gap-3 rounded-xl border border-dashed border-border p-8">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Icon as={Bookmark} size={22} className="text-muted-foreground" />
        </View>
        <Text className="font-semibold">No saved lists yet</Text>
        <Text className="text-center text-sm text-muted-foreground">
          Save the things you buy often, then add them all to your grocery list with one tap.
        </Text>
      </View>
    )

  return (
    <Screen edges={[]}>
      <FlatList
        data={savedLists ?? []}
        keyExtractor={(list) => list.id}
        contentContainerClassName="p-4 pb-10"
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        renderItem={({ item: list }) => {
          const missing = list.items.filter((name) => !waiting.has(normalizeName(name)))
          return (
            <Pressable
              onPress={() => navigation.navigate(route.SAVED_LIST, { id: list.id })}
              accessibilityRole="button"
              className="mb-3 flex-row items-center gap-3 rounded-xl border border-border bg-card p-4 active:bg-accent"
            >
              <View className="flex-1">
                <Text className="font-semibold" numberOfLines={1}>
                  {list.name}
                </Text>
                <Text className="text-sm text-muted-foreground" numberOfLines={2}>
                  {list.items.length ? `${list.items.length} · ${list.items.join(', ')}` : 'No items yet'}
                </Text>
              </View>
              {list.items.length ? (
                <Button
                  size="sm"
                  disabled={!missing.length}
                  accessibilityLabel={`Add ${list.name} to the grocery list`}
                  onPress={() => addToList(missing, () => navigation.popTo(route.GROCERIES))}
                >
                  <Text>{missing.length ? 'Add all' : 'On list'}</Text>
                </Button>
              ) : null}
            </Pressable>
          )
        }}
      />
    </Screen>
  )
}

export default SavedListsScreen

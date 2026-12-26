import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Alert, FlatList, Pressable, View } from 'react-native'
import { Ellipsis, Plus, X } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'
import { cn } from '@/lib/utils'
import savedListsApi from '../api/savedLists'
import IconButton from '../components/IconButton'
import Screen from '../components/Screen'
import { useGroceries } from '../groceries/GroceryContext'
import { useAddToList } from '../groceries/useAddToList'
import route from '../navigation/route'
import { useSpace } from '../spaces/SpaceContext'
import { normalizeName } from '../utility/groceryCategories'
import { promptText, showMenu } from '../utility/menu'

// One saved list: tick the items wanted this time and add them to the grocery list, or
// change what's saved. Everything starts ticked except items already waiting on the list.
function SavedListScreen({ navigation, route: screenRoute }) {
  const colors = useThemeColors()
  const { spaceId } = useSpace()
  const { items, savedLists } = useGroceries()
  const addToList = useAddToList()
  const [newItem, setNewItem] = useState('')
  const [ticked, setTicked] = useState({}) // item name -> the person's own choice
  const seen = useRef(false)

  const list = savedLists?.find((l) => l.id === screenRoute.params.id)
  const names = list?.items ?? []
  const waiting = new Set(items.filter((item) => !item.checked).map((item) => normalizeName(item.name)))
  const onList = (name) => waiting.has(normalizeName(name))
  const isTicked = (name) => ticked[name] ?? !onList(name)
  const chosen = names.filter(isTicked)

  // Close when the list is deleted (by anyone) or the space changes. A list made a moment
  // ago may take an instant to arrive, so only after it has been here.
  useEffect(() => {
    if (list) seen.current = true
    else if (seen.current) navigation.goBack()
  }, [!!list])

  const run = (promise) =>
    promise.catch(() => Alert.alert('Could not update the saved list', 'Check your connection and try again.'))

  const openActions = () =>
    showMenu({
      title: list.name,
      options: ['Rename', 'Delete list'],
      destructiveIndex: 1,
      onSelect: (index) =>
        index === 0
          ? promptText({
              title: 'List name',
              defaultValue: list.name,
              onSubmit: (name) => run(savedListsApi.renameSavedList(spaceId, list.id, name)),
            })
          : Alert.alert(`Delete "${list.name}"?`, 'Your grocery list stays as it is.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => run(savedListsApi.deleteSavedList(spaceId, list.id)),
              },
            ]),
    })

  useLayoutEffect(() => {
    navigation.setOptions({
      title: list?.name ?? '',
      headerRight: list
        ? () => (
            <IconButton variant="secondary" onPress={openActions} accessibilityLabel="List actions">
              <Icon as={Ellipsis} size={16} />
            </IconButton>
          )
        : undefined,
    })
  }, [list, spaceId])

  const handleSaveItem = () => {
    const name = newItem.trim()
    if (!name || !list) return
    setNewItem('')
    if (names.some((item) => normalizeName(item) === normalizeName(name))) return
    run(savedListsApi.addSavedItem(spaceId, list.id, name))
  }

  return (
    <Screen edges={[]}>
      <View className="flex-row gap-2 px-4 py-3">
        <Input
          value={newItem}
          onChangeText={setNewItem}
          onSubmitEditing={handleSaveItem}
          submitBehavior="submit"
          returnKeyType="done"
          placeholder="Add an item to this saved list"
          placeholderTextColor={colors.mutedForeground}
          autoCapitalize="none"
          className="flex-1"
        />
        <Button size="icon" onPress={handleSaveItem} disabled={!newItem.trim()} accessibilityLabel="Save item">
          <Icon as={Plus} size={18} className="text-primary-foreground" />
        </Button>
      </View>
      <FlatList
        data={names}
        keyExtractor={(name) => name}
        extraData={[ticked, items]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListEmptyComponent={
          list ? (
            <Text className="px-4 pt-6 text-center text-sm text-muted-foreground">
              Nothing saved yet. Add the things you buy often.
            </Text>
          ) : null
        }
        renderItem={({ item: name }) => {
          const checked = isTicked(name)
          const toggle = () => setTicked((current) => ({ ...current, [name]: !checked }))
          return (
            <Pressable
              onPress={toggle}
              className="flex-row items-center gap-3 border-b border-border px-4 py-3 active:bg-accent"
            >
              <Checkbox checked={checked} onCheckedChange={toggle} />
              <Text className={cn('flex-1 text-base', !checked && 'text-muted-foreground')}>{name}</Text>
              {onList(name) ? <Text className="text-xs text-muted-foreground">On list</Text> : null}
              <Pressable
                onPress={() => run(savedListsApi.removeSavedItem(spaceId, list.id, name))}
                hitSlop={8}
                accessibilityLabel={`Remove ${name} from this saved list`}
                className="active:opacity-60"
              >
                <Icon as={X} size={16} className="text-muted-foreground" />
              </Pressable>
            </Pressable>
          )
        }}
      />
      <View className="border-t border-border bg-background px-4 py-3">
        <Button
          size="lg"
          disabled={!chosen.length}
          onPress={() => addToList(chosen, () => navigation.popTo(route.GROCERIES))}
        >
          <Text>
            {chosen.length
              ? `Add ${chosen.length} item${chosen.length === 1 ? '' : 's'} to grocery list`
              : 'Select items to add'}
          </Text>
        </Button>
      </View>
    </Screen>
  )
}

export default SavedListScreen

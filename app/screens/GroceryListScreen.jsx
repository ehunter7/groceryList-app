import React, { useContext, useMemo, useState } from 'react'
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, Pressable, SectionList, View } from 'react-native'
import { Plus, ShoppingCart } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { THEME } from '@/lib/theme'
import { cn } from '@/lib/utils'
import groceries from '../api/groceries'
import AuthContext from '../auth/context'
import Screen from '../components/Screen'
import { useGroceries } from '../groceries/GroceryContext'
import { GROCERY_CATEGORIES } from '../utility/groceryCategories'

// iOS action sheet, falling back to an alert elsewhere. Last option is Cancel.
const showMenu = ({ title, options, destructiveIndex, onSelect }) => {
  const all = [...options, 'Cancel']
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { title, options: all, cancelButtonIndex: all.length - 1, destructiveButtonIndex: destructiveIndex },
      (index) => index < options.length && onSelect(index),
    )
  } else {
    Alert.alert(title, undefined, [
      ...options.map((text, index) => ({ text, onPress: () => onSelect(index) })),
      { text: 'Cancel', style: 'cancel' },
    ])
  }
}

function GroceryRow({ item, onToggle, onLongPress }) {
  return (
    <Pressable
      onPress={onToggle}
      onLongPress={onLongPress}
      className="flex-row items-center gap-3 border-b border-border bg-background px-4 py-3 active:bg-accent"
    >
      <Checkbox checked={item.checked} onCheckedChange={onToggle} />
      <View className="flex-1">
        <Text className={cn('text-base', item.checked && 'text-muted-foreground line-through')}>{item.name}</Text>
        {item.recipeTitle ? (
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            {item.recipeTitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  )
}

function GroceryListScreen() {
  const { user } = useContext(AuthContext)
  const { items, loading, error } = useGroceries()
  const [newItem, setNewItem] = useState('')
  const family = user.family

  const remaining = items.filter((item) => !item.checked)
  const checked = items.filter((item) => item.checked)

  // Unchecked items grouped by aisle, then everything already in the cart.
  const sections = useMemo(() => {
    const groups = GROCERY_CATEGORIES.map((category) => ({
      title: category,
      data: remaining.filter((item) => (GROCERY_CATEGORIES.includes(item.category) ? item.category : 'Other') === category),
    })).filter((section) => section.data.length)
    if (checked.length) groups.push({ title: 'In cart', data: checked, done: true })
    return groups
  }, [items])

  const run = (promise) =>
    promise.catch(() => Alert.alert('Could not update the list', 'Check your connection and try again.'))

  const handleAdd = () => {
    const name = newItem.trim()
    if (!name) return
    setNewItem('')
    run(groceries.addItems(family, [name], items))
  }

  const handleLongPress = (item) =>
    showMenu({
      title: item.name,
      options: ['Change aisle', 'Delete'],
      destructiveIndex: 1,
      onSelect: (index) => {
        if (index === 1) return run(groceries.removeItem(family, item.id))
        showMenu({
          title: `Move "${item.name}" to`,
          options: GROCERY_CATEGORIES,
          onSelect: (i) => run(groceries.setCategory(family, item.id, GROCERY_CATEGORIES[i])),
        })
      },
    })

  const handleClearChecked = () =>
    Alert.alert('Clear checked items?', `Removes ${checked.length} item${checked.length === 1 ? '' : 's'} from the list.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => run(groceries.clearChecked(family, items)) },
    ])

  const allChecked = items.length > 0 && remaining.length === 0

  const header = (
    <View className="gap-4 px-4 pb-4">
      <View className="flex-row items-end justify-between pt-2">
        <View className="gap-1">
          <Text className="text-3xl font-bold tracking-tight">Groceries</Text>
          <Text className="text-sm text-muted-foreground">
            {items.length === 0
              ? `Shared with ${family}`
              : `${remaining.length} left · ${checked.length} in cart`}
          </Text>
        </View>
      </View>

      <View className="flex-row gap-2">
        <Input
          value={newItem}
          onChangeText={setNewItem}
          onSubmitEditing={handleAdd}
          submitBehavior="submit"
          returnKeyType="done"
          placeholder="Add an item, e.g. milk"
          autoCapitalize="none"
          className="flex-1"
        />
        <Button size="icon" onPress={handleAdd} disabled={!newItem.trim()} accessibilityLabel="Add item">
          <Plus color={THEME.primaryForeground} size={18} />
        </Button>
      </View>

      {items.length > 0 ? (
        <View className="flex-row gap-2">
          <Button
            size="sm"
            variant="outline"
            onPress={() => run(groceries.setAllChecked(family, items, !allChecked))}
          >
            <Text>{allChecked ? 'Uncheck all' : 'Check all'}</Text>
          </Button>
          {checked.length ? (
            <Button size="sm" variant="ghost" onPress={handleClearChecked}>
              <Text className="text-destructive">Clear checked</Text>
            </Button>
          ) : null}
        </View>
      ) : null}

      {error ? (
        <Text className="text-sm text-destructive">Couldn't load the list. Check your connection.</Text>
      ) : null}
    </View>
  )

  const empty = loading ? (
    <ActivityIndicator className="mt-16" color={THEME.mutedForeground} />
  ) : (
    <View className="mx-4 mt-6 items-center gap-3 rounded-xl border border-dashed border-border p-8">
      <View className="h-12 w-12 items-center justify-center rounded-full bg-muted">
        <ShoppingCart color={THEME.mutedForeground} size={22} />
      </View>
      <Text className="font-semibold">Your list is empty</Text>
      <Text className="text-center text-sm text-muted-foreground">
        Add items above, or open a recipe and tap "Add to grocery list".
      </Text>
    </View>
  )

  return (
    <Screen>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        stickySectionHeadersEnabled
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="pb-8"
        renderSectionHeader={({ section }) => (
          <View className="flex-row items-center justify-between border-b border-border bg-muted px-4 py-1.5">
            <Text className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {section.title}
            </Text>
            <Text className="text-xs text-muted-foreground">{section.data.length}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <GroceryRow
            item={item}
            onToggle={() => run(groceries.setChecked(family, item.id, !item.checked))}
            onLongPress={() => handleLongPress(item)}
          />
        )}
        ListFooterComponent={
          items.length ? (
            <Text className="px-4 pt-4 text-center text-xs text-muted-foreground">
              Press and hold an item to change its aisle or delete it.
            </Text>
          ) : null
        }
      />
    </Screen>
  )
}

export default GroceryListScreen

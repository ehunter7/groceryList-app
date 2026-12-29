import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, SectionList, View } from 'react-native'
import { Bookmark, ChevronDown, ChevronRight, History, Plus, ShoppingCart, Users } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'
import { cn } from '@/lib/utils'
import groceries from '../api/groceries'
import { getCartCollapsed, getShowAddedBy, saveCartCollapsed, saveShowAddedBy } from '../auth/preferences'
import SparkBurst from '../components/effects/SparkBurst'
import StrikeText from '../components/effects/StrikeText'
import VanishInput from '../components/effects/VanishInput'
import IconButton from '../components/IconButton'
import PageHeader from '../components/PageHeader'
import Screen from '../components/Screen'
import { isPersonal, spaceLabel } from '../api/spaces'
import { useGroceries } from '../groceries/GroceryContext'
import { useAddToList } from '../groceries/useAddToList'
import route from '../navigation/route'
import { useSpace } from '../spaces/SpaceContext'
import { GROCERY_CATEGORIES, normalizeName } from '../utility/groceryCategories'
import { promptText, showMenu } from '../utility/menu'

const UNDO_MS = 5000
// How long a tapped item stays where it is, so the check-off animation can be seen.
const HOLD_MS = 550
const HINTS = ['Add an item, e.g. milk', 'Add eggs', 'Add something for dinner', 'Add coffee']

// Only the checkbox and wording (at least half the row) check an item off. The strip on
// the right does nothing when tapped, so there's a safe place to scroll. Press and hold
// works anywhere on the row.
function GroceryRow({ item, showAddedBy, onToggle, onLongPress }) {
  const details = [showAddedBy && item.addedBy?.name, item.recipeTitle].filter(Boolean).join(' · ')
  return (
    <Pressable
      onLongPress={onLongPress}
      accessible={false}
      className="flex-row border-b border-border bg-background"
    >
      <Pressable
        onPress={onToggle}
        onLongPress={onLongPress}
        className="min-w-[50%] max-w-[80%] flex-row items-center gap-3 py-3 pl-4 pr-3 active:opacity-60"
      >
        <SparkBurst active={item.checked}>
          <Checkbox checked={item.checked} onCheckedChange={onToggle} />
        </SparkBurst>
        <View className="flex-shrink">
          <StrikeText struck={item.checked}>{item.name}</StrikeText>
          {details ? (
            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
              {details}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Pressable>
  )
}

function GroceryListScreen({ navigation }) {
  const colors = useThemeColors()
  const { items, history, loading, error } = useGroceries()
  const [newItem, setNewItem] = useState('')
  const [showAddedBy, setShowAddedBy] = useState(false)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const { spaceId: family, space } = useSpace()
  const addToList = useAddToList()

  const [cartCollapsed, setCartCollapsed] = useState(false)

  useEffect(() => {
    getShowAddedBy().then(setShowAddedBy)
    getCartCollapsed().then(setCartCollapsed)
  }, [])

  // The last item tapped, offered for undo for a few seconds: { id, checked, at }.
  const [lastToggle, setLastToggle] = useState(null)
  useEffect(() => {
    if (!lastToggle) return undefined
    const timer = setTimeout(() => setLastToggle(null), UNDO_MS)
    return () => clearTimeout(timer)
  }, [lastToggle])

  // Items just tapped keep their old place for a moment: { [id]: wasChecked }. Only where
  // they show is held back; the change itself is saved right away.
  const [held, setHeld] = useState({})
  const holdTimers = useRef({})
  useEffect(() => () => Object.values(holdTimers.current).forEach(clearTimeout), [])
  const hold = (item) => {
    setHeld((current) => ({ ...current, [item.id]: current[item.id] ?? item.checked }))
    clearTimeout(holdTimers.current[item.id])
    holdTimers.current[item.id] = setTimeout(() => {
      delete holdTimers.current[item.id]
      setHeld(({ [item.id]: _, ...rest }) => rest)
    }, HOLD_MS)
  }

  // Tap the "In cart" header to hide or show checked items; remembered on this phone.
  const toggleCart = () => {
    setCartCollapsed(!cartCollapsed)
    saveCartCollapsed(!cartCollapsed)
  }

  const toggleAddedBy = () => {
    setShowAddedBy(!showAddedBy)
    saveShowAddedBy(!showAddedBy)
  }

  const remaining = items.filter((item) => !item.checked)
  const checked = items.filter((item) => item.checked)

  // Unchecked items grouped by aisle, then everything already in the cart.
  const sections = useMemo(() => {
    const inCart = (item) => held[item.id] ?? item.checked
    const toBuy = items.filter((item) => !inCart(item))
    const cart = items.filter(inCart)
    const groups = GROCERY_CATEGORIES.map((category) => ({
      title: category,
      data: toBuy.filter(
        (item) => (GROCERY_CATEGORIES.includes(item.category) ? item.category : 'Other') === category,
      ),
    })).filter((section) => section.data.length)
    // When collapsed the header stays (with its count) but the rows are hidden.
    if (cart.length) {
      groups.push({ title: 'In cart', data: cartCollapsed ? [] : cart, count: cart.length, collapsible: true })
    }
    return groups
  }, [items, held, cartCollapsed])

  const run = (promise) =>
    promise.catch(() => Alert.alert('Could not update the list', 'Check your connection and try again.'))

  const toggleItem = (item) => {
    hold(item)
    setLastToggle({ id: item.id, checked: !item.checked, at: Date.now() })
    run(groceries.setChecked(family, item.id, !item.checked))
  }

  // Gone once the item is deleted, or someone has already changed it back.
  const undoItem = lastToggle && items.find((i) => i.id === lastToggle.id && i.checked === lastToggle.checked)
  const undoToggle = () => {
    setLastToggle(null)
    run(groceries.setChecked(family, undoItem.id, !undoItem.checked))
  }

  // A name added before keeps its remembered aisle (addItems looks it up in history).
  // The box keeps its text until the item is really added (a guest is asked for a name).
  const [sent, setSent] = useState(null)
  const addByName = (raw) => {
    const name = raw.trim()
    if (!name) return
    addToList([name], () => {
      setNewItem('')
      setSent({ text: name, at: Date.now() })
    })
  }
  const handleAdd = () => addByName(newItem)

  // Past items matching what's being typed: names starting with it first, then names
  // with a word starting with it; most-used first. Items already waiting on the list
  // are left out.
  const suggestions = useMemo(() => {
    const term = normalizeName(newItem)
    if (!term) return []
    const waiting = new Set(remaining.map((item) => normalizeName(item.name)))
    return [...history.values()]
      .map((entry) => {
        const key = normalizeName(entry.name)
        if (waiting.has(key)) return null
        const rank = key.startsWith(term) ? 0 : key.split(' ').some((word) => word.startsWith(term)) ? 1 : -1
        return rank < 0 ? null : { ...entry, rank }
      })
      .filter(Boolean)
      .sort((a, b) => a.rank - b.rank || (b.count ?? 0) - (a.count ?? 0) || (b.lastUsed ?? 0) - (a.lastUsed ?? 0))
      .slice(0, 6)
  }, [newItem, history, items])

  // Header + button: scroll to the add box and open the keyboard.
  const focusAdd = () => {
    listRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true })
    inputRef.current?.focus()
  }

  const handleLongPress = (item) =>
    showMenu({
      title: item.name,
      message: item.addedBy?.name ? `Added by ${item.addedBy.name}` : undefined,
      options: ['Edit name', 'Change aisle', 'Delete'],
      destructiveIndex: 2,
      onSelect: (index) => {
        if (index === 0) {
          return promptText({
            title: 'Edit item',
            defaultValue: item.name,
            onSubmit: (name) => run(groceries.renameItem(family, item, name)),
          })
        }
        if (index === 2) return run(groceries.removeItem(family, item.id))
        showMenu({
          title: `Move "${item.name}" to`,
          options: GROCERY_CATEGORIES,
          onSelect: (i) => run(groceries.setCategory(family, item, GROCERY_CATEGORIES[i])),
        })
      },
    })

  const handleClearChecked = () =>
    Alert.alert(
      'Clear checked items?',
      `Removes ${checked.length} item${checked.length === 1 ? '' : 's'} from the list.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: () => run(groceries.clearChecked(family, items)) },
      ],
    )

  const allChecked = items.length > 0 && remaining.length === 0

  const header = (
    <View className="gap-4 px-4 pb-4">
      <PageHeader
        title="Groceries"
        subtitle={items.length === 0 ? isPersonal(space) ? 'Just for you' : `Shared with ${spaceLabel(space)}` : `${remaining.length} left · ${checked.length} in cart`}
      >
        <IconButton
          variant={showAddedBy ? 'secondary' : 'outline'}
          onPress={toggleAddedBy}
          accessibilityLabel={showAddedBy ? 'Hide who added items' : 'Show who added items'}
        >
          <Icon as={Users} size={18} className={showAddedBy ? undefined : 'text-muted-foreground'} />
        </IconButton>
        <IconButton variant="default" onPress={focusAdd} accessibilityLabel="Add item">
          <Icon as={Plus} size={18} className="text-primary-foreground" />
        </IconButton>
      </PageHeader>

      <View className="flex-row gap-2">
        <VanishInput
          ref={inputRef}
          value={newItem}
          onChangeText={setNewItem}
          onSubmitEditing={handleAdd}
          submitBehavior="submit"
          returnKeyType="done"
          placeholders={HINTS}
          sent={sent}
          autoCapitalize="none"
          className="flex-1"
        />
        <Button size="icon" onPress={handleAdd} disabled={!newItem.trim()} accessibilityLabel="Add item">
          <Icon as={Plus} size={18} className="text-primary-foreground" />
        </Button>
      </View>

      {suggestions.length ? (
        <View className="-mt-2 overflow-hidden rounded-md border border-border bg-popover">
          {suggestions.map((entry, index) => (
            <Pressable
              key={entry.name}
              onPress={() => addByName(entry.name)}
              accessibilityLabel={`Add ${entry.name}`}
              className={cn(
                'flex-row items-center gap-3 px-3 py-2.5 active:bg-accent',
                index > 0 && 'border-t border-border',
              )}
            >
              <Icon as={History} size={14} className="text-muted-foreground" />
              <Text className="flex-1" numberOfLines={1}>
                {entry.name}
              </Text>
              <Text className="text-xs text-muted-foreground">{entry.category}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View className="w-full flex-row items-center justify-between gap-2">
        <View className="flex-shrink flex-row flex-wrap gap-2">
          {items.length > 0 ? (
            <Button
              size="sm"
              variant="outline"
              onPress={() => run(groceries.setAllChecked(family, items, !allChecked))}
            >
              <Text>{allChecked ? 'Uncheck all' : 'Check all'}</Text>
            </Button>
          ) : null}
          {checked.length ? (
            <Button size="sm" variant="ghost" onPress={handleClearChecked}>
              <Text className="text-destructive">Clear checked</Text>
            </Button>
          ) : null}
        </View>
        <Button size="sm" variant="outline" onPress={() => navigation.navigate(route.SAVED_LISTS)}>
          <Icon as={Bookmark} size={14} />
          <Text>Saved lists</Text>
        </Button>
      </View>

      {error ? <Text className="text-sm text-destructive">Couldn't load the list. Check your connection.</Text> : null}
    </View>
  )

  const empty = loading ? (
    <ActivityIndicator className="mt-16" color={colors.mutedForeground} />
  ) : (
    <View className="mx-4 mt-6 items-center gap-3 rounded-xl border border-dashed border-border p-8">
      <View className="h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Icon as={ShoppingCart} size={22} className="text-muted-foreground" />
      </View>
      <Text className="font-semibold">Your list is empty</Text>
      <Text className="text-center text-sm text-muted-foreground">
        Add items above, use a saved list, or open a recipe and tap "Add to list".
      </Text>
    </View>
  )

  return (
    <Screen glow>
      <SectionList
        ref={listRef}
        sections={sections}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        stickySectionHeadersEnabled
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="pb-24"
        renderSectionHeader={({ section }) => {
          const content = (
            <>
              <View className="flex-row items-center gap-1">
                {section.collapsible ? (
                  <Icon
                    as={cartCollapsed ? ChevronRight : ChevronDown}
                    size={14}
                    className="text-muted-foreground"
                  />
                ) : null}
                <Text className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {section.title}
                </Text>
              </View>
              <Text className="text-xs text-muted-foreground">{section.count ?? section.data.length}</Text>
            </>
          )
          const className = 'flex-row items-center justify-between border-b border-border bg-muted px-4 py-1.5'
          return section.collapsible ? (
            <Pressable
              onPress={toggleCart}
              accessibilityRole="button"
              accessibilityLabel={cartCollapsed ? 'Show items in cart' : 'Hide items in cart'}
              className={cn(className, 'py-2.5 active:opacity-70')}
            >
              {content}
            </Pressable>
          ) : (
            <View className={className}>{content}</View>
          )
        }}
        renderItem={({ item }) => (
          <GroceryRow
            item={item}
            showAddedBy={showAddedBy}
            onToggle={() => toggleItem(item)}
            onLongPress={() => handleLongPress(item)}
          />
        )}
        ListFooterComponent={
          items.length ? (
            <Text className="px-4 pt-4 text-center text-xs text-muted-foreground">
              Press and hold an item to rename it, change its aisle or delete it.
            </Text>
          ) : null
        }
      />
      {undoItem ? (
        <View className="absolute bottom-3 left-4 right-4 flex-row items-center gap-3 rounded-lg bg-foreground py-1 pl-4 pr-1 shadow-lg">
          <Text className="flex-1 text-sm text-background" numberOfLines={1}>
            {undoItem.checked ? `${undoItem.name} moved to cart` : `${undoItem.name} back on the list`}
          </Text>
          <Pressable
            onPress={undoToggle}
            accessibilityRole="button"
            accessibilityLabel={`Undo ${undoItem.name}`}
            className="min-h-11 justify-center px-4 active:opacity-60"
          >
            <Text className="font-semibold text-background">Undo</Text>
          </Pressable>
        </View>
      ) : null}
    </Screen>
  )
}

export default GroceryListScreen

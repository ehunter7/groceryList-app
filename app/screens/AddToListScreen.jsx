import React, { useMemo, useState } from 'react'
import { Alert, Pressable, SectionList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import groceries from '../api/groceries'
import { useRecipes } from '../recipes/RecipesContext'
import { useSpace } from '../spaces/SpaceContext'
import { useWithName } from '../spaces/useEditName'
import Screen from '../components/Screen'
import { useGroceries } from '../groceries/GroceryContext'
import route from '../navigation/route'
import { normalizeName } from '../utility/groceryCategories'

// Sheet for choosing which ingredients go on the grocery list, from one recipe or a
// whole week of planned recipes. Everything starts selected except items already
// waiting on the list.
function AddToListScreen({ navigation, route: screenRoute }) {
  const insets = useSafeAreaInsets()
  const { recipes } = useRecipes()
  const { space, spaceId } = useSpace()
  const withName = useWithName()
  const { items, history } = useGroceries()
  const [saving, setSaving] = useState(false)

  const onList = useMemo(
    () => new Set(items.filter((item) => !item.checked).map((item) => normalizeName(item.name))),
    [items],
  )

  // One section per recipe; each row keyed `${recipeId}:${index}`.
  const sections = useMemo(() => {
    const ids = screenRoute.params?.recipeIds ?? []
    return ids
      .map((id) => recipes.find((entry) => entry.id === id))
      .filter(Boolean)
      .map((entry) => ({
        title: entry.recipe.title,
        data: (entry.recipe.ingredients ?? [])
          .filter((item) => item.content?.trim())
          .map((item, index) => ({
            key: `${entry.id}:${index}`,
            name: item.content.trim(),
            recipeTitle: entry.recipe.title,
          })),
      }))
      .filter((section) => section.data.length)
  }, [screenRoute.params, recipes])

  const allRows = sections.flatMap((section) => section.data)
  const [selected, setSelected] = useState(
    () => new Set(allRows.filter((row) => !onList.has(normalizeName(row.name))).map((row) => row.key)),
  )

  const toggle = (key) =>
    setSelected((current) => {
      const next = new Set(current)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })

  const allSelected = allRows.length > 0 && allRows.every((row) => selected.has(row.key))
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(allRows.map((row) => row.key)))

  const handleAdd = async (addedBy) => {
    setSaving(true)
    try {
      const chosen = allRows
        .filter((row) => selected.has(row.key))
        .map(({ name, recipeTitle }) => ({ name, recipeTitle }))
      const added = await groceries.addItems(
        spaceId,
        chosen,
        items,
        { addedBy },
        history,
      )
      navigation.goBack()
      Alert.alert(
        'Grocery list updated',
        added ? `Added ${added} item${added === 1 ? '' : 's'}.` : 'Everything was already on the list.',
        [
          { text: 'OK' },
          { text: 'View list', onPress: () => navigation.navigate(route.GROCERIES_TAB, { screen: route.GROCERIES, pop: true }) },
        ],
      )
    } catch (error) {
      setSaving(false)
      Alert.alert('Could not add to the list', 'Check your connection and try again.')
    }
  }

  return (
    <Screen edges={[]}>
      <SectionList
        sections={sections}
        keyExtractor={(row) => row.key}
        stickySectionHeadersEnabled
        contentContainerClassName="pb-4"
        ListHeaderComponent={
          <View className="flex-row items-center justify-between px-4 py-3">
            <Text className="text-sm text-muted-foreground">
              {selected.size} of {allRows.length} selected
            </Text>
            <Button size="sm" variant="ghost" onPress={toggleAll} disabled={!allRows.length}>
              <Text>{allSelected ? 'Deselect all' : 'Select all'}</Text>
            </Button>
          </View>
        }
        ListEmptyComponent={
          <Text className="px-4 text-center text-sm text-muted-foreground">No ingredients to add.</Text>
        }
        renderSectionHeader={({ section }) =>
          sections.length > 1 ? (
            <View className="border-b border-border bg-muted px-4 py-1.5">
              <Text className="text-xs font-semibold uppercase tracking-wide text-muted-foreground" numberOfLines={1}>
                {section.title}
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item: row }) => {
          const checked = selected.has(row.key)
          const already = onList.has(normalizeName(row.name))
          return (
            <Pressable
              onPress={() => toggle(row.key)}
              className="flex-row items-center gap-3 border-b border-border px-4 py-3 active:bg-accent"
            >
              <Checkbox checked={checked} onCheckedChange={() => toggle(row.key)} />
              <Text className={cn('flex-1 text-base', !checked && 'text-muted-foreground')}>{row.name}</Text>
              {already ? <Text className="text-xs text-muted-foreground">On list</Text> : null}
            </Pressable>
          )
        }}
      />
      <View className="border-t border-border bg-background px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button size="lg" disabled={selected.size === 0 || saving} onPress={() => withName(space, handleAdd)}>
          <Text>
            {saving
              ? 'Adding…'
              : selected.size
                ? `Add ${selected.size} item${selected.size === 1 ? '' : 's'}`
                : 'Select items to add'}
          </Text>
        </Button>
      </View>
    </Screen>
  )
}

export default AddToListScreen

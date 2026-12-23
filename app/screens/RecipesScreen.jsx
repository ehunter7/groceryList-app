import React, { useContext, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, Pressable, ScrollView, useWindowDimensions, View } from 'react-native'
import { ChefHat, LayoutGrid, List, Plus, Search } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'
import API from '../api/api'
import AuthContext from '../auth/context'
import { getRecipeLayout, saveRecipeLayout } from '../auth/preferences'
import Card from '../components/Card'
import IconButton from '../components/IconButton'
import PageHeader from '../components/PageHeader'
import RecipeImage from '../components/RecipeImage'
import Screen from '../components/Screen'
import TodayCard from '../components/TodayCard'
import WeekStrip from '../components/WeekStrip'
import { categories } from '../config/categories'
import { useMealPlan } from '../mealPlan/MealPlanContext'
import route from '../navigation/route'
import { todayKey } from '../utility/dates'
import { totalMinutes } from '../utility/recipe'

const GRID_COLUMNS = 3
const GRID_GAP = 2
const RECENT = 'recent'

function RecipesScreen({ navigation }) {
  const colors = useThemeColors()
  const { width } = useWindowDimensions()
  const { user, recipes, setRecipes } = useContext(AuthContext)
  const { recentRecipeIds } = useMealPlan()
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState(null)
  const [layout, setLayout] = useState('list')

  useEffect(() => {
    getRecipeLayout().then((saved) => saved && setLayout(saved))
  }, [])

  const toggleLayout = () => {
    const next = layout === 'grid' ? 'list' : 'grid'
    setLayout(next)
    saveRecipeLayout(next)
  }

  const loadRecipes = async () => {
    setLoading(true)
    try {
      setRecipes(await API.getRecipes(user.family))
      setError(false)
    } catch (e) {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecipes()
  }, [user.family])

  // "Recent" lists recipes from past meal plans, most recently planned first;
  // otherwise newest first. Then the search box narrows it down.
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    let list
    if (filter === RECENT) {
      const byId = new Map(recipes.map((entry) => [entry.id, entry]))
      list = recentRecipeIds.map((id) => byId.get(id)).filter(Boolean)
    } else {
      list = [...recipes].sort((a, b) => (b.createAt ?? 0) - (a.createAt ?? 0))
      if (filter) list = list.filter(({ recipe }) => recipe.category?.value === filter)
    }
    if (!term) return list
    return list.filter(({ recipe }) =>
      [recipe.title, recipe.description].some((field) => field?.toLowerCase().includes(term)),
    )
  }, [recipes, search, filter, recentRecipeIds])

  const openRecipe = (item) => navigation.navigate(route.RECIPE_DETAILS, item)
  const openPlanned = (planEntry) => {
    const recipe = recipes.find((entry) => entry.id === planEntry.recipeId)
    if (recipe) openRecipe(recipe)
    else Alert.alert('Recipe not found', 'This recipe may have been removed.')
  }
  const isGrid = layout === 'grid'
  const tileSize = (width - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS

  const chips = [
    { label: 'All', value: null },
    { label: 'Recent', value: RECENT },
    ...categories.map(({ label, value }) => ({ label, value })),
  ]

  const header = (
    <View className="gap-4 pb-4">
      <View className="px-4">
        <PageHeader
          title="Recipes"
          subtitle={`${recipes.length} ${recipes.length === 1 ? 'recipe' : 'recipes'} · ${user.family}`}
        >
          <IconButton onPress={toggleLayout} accessibilityLabel={isGrid ? 'Show as list' : 'Show as grid'}>
            <Icon as={isGrid ? List : LayoutGrid} size={18} />
          </IconButton>
          <IconButton
            variant="default"
            onPress={() => navigation.navigate(route.RECIPE_EDIT)}
            accessibilityLabel="Add recipe"
          >
            <Icon as={Plus} size={18} className="text-primary-foreground" />
          </IconButton>
        </PageHeader>
      </View>

      <View className="gap-3 px-4">
        <TodayCard onOpenEntry={openPlanned} onPlanToday={() => navigation.navigate(route.PICK_RECIPE, { day: todayKey() })} />
        <WeekStrip onPress={() => navigation.navigate(route.MEAL_PLAN)} />
      </View>

      <View className="justify-center px-4">
        <View className="absolute left-7 z-10">
          <Icon as={Search} size={16} className="text-muted-foreground" />
        </View>
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder="Search recipes"
          placeholderTextColor={colors.mutedForeground}
          returnKeyType="search"
          clearButtonMode="while-editing"
          className="pl-9"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4">
        {chips.map((item) => {
          const active = filter === item.value
          return (
            <Button
              key={item.label}
              size="sm"
              variant={active ? 'default' : 'outline'}
              className="rounded-full"
              onPress={() => setFilter(item.value)}
            >
              <Text>{item.label}</Text>
            </Button>
          )
        })}
      </ScrollView>

      {error ? (
        <View className="mx-4 flex-row items-center justify-between rounded-lg border border-destructive/40 bg-destructive/5 p-3">
          <Text className="flex-1 text-sm text-destructive">Couldn't load your recipes.</Text>
          <Button size="sm" variant="outline" onPress={loadRecipes}>
            <Text>Retry</Text>
          </Button>
        </View>
      ) : null}
    </View>
  )

  const emptyText =
    filter === RECENT
      ? ['Nothing cooked yet', 'Recipes from your past meal plans show up here.']
      : recipes.length
        ? ['No matches', 'Try a different search or category.']
        : ['No recipes yet', 'Tap + to add your first recipe.']

  const empty =
    loading && recipes.length === 0 ? (
      <ActivityIndicator className="mt-16" color={colors.mutedForeground} />
    ) : (
      <View className="mx-4 mt-6 items-center gap-3 rounded-xl border border-dashed border-border p-8">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Icon as={ChefHat} size={22} className="text-muted-foreground" />
        </View>
        <Text className="font-semibold">{emptyText[0]}</Text>
        <Text className="text-center text-sm text-muted-foreground">{emptyText[1]}</Text>
      </View>
    )

  return (
    <Screen>
      <FlatList
        key={layout}
        data={visible}
        numColumns={isGrid ? GRID_COLUMNS : 1}
        columnWrapperStyle={isGrid ? { gap: GRID_GAP } : undefined}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={{ paddingBottom: 24, gap: isGrid ? GRID_GAP : 0 }}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshing={loading && recipes.length > 0}
        onRefresh={loadRecipes}
        renderItem={({ item }) =>
          isGrid ? (
            <Pressable
              onPress={() => openRecipe(item)}
              accessibilityLabel={item.recipe.title}
              className="active:opacity-80"
              style={{ width: tileSize, height: tileSize }}
            >
              <RecipeImage uri={item.recipe.image} className="h-full w-full" iconSize={22} />
            </Pressable>
          ) : (
            <View className="px-4">
              <Card
                title={item.recipe.title}
                subTitle={item.recipe.description}
                imageUrl={item.recipe.image}
                category={item.recipe.category?.label}
                totalTime={totalMinutes(item.recipe)}
                addedBy={item.addedBy?.name}
                onPress={() => openRecipe(item)}
              />
            </View>
          )
        }
      />
    </Screen>
  )
}

export default RecipesScreen

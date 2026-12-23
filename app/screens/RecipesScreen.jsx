import React, { useContext, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, ScrollView, View } from 'react-native'
import { ChefHat, Search } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { THEME } from '@/lib/theme'
import { cn } from '@/lib/utils'
import API from '../api/api'
import AuthContext from '../auth/context'
import Card from '../components/Card'
import Screen from '../components/Screen'
import { categories } from '../config/categories'
import route from '../navigation/route'
import { totalMinutes } from '../utility/recipe'

function RecipesScreen({ navigation }) {
  const { user, recipes, setRecipes } = useContext(AuthContext)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(null)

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

  // Newest first, filtered by the search box and category chip.
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return [...recipes]
      .sort((a, b) => (b.createAt ?? 0) - (a.createAt ?? 0))
      .filter(({ recipe }) => {
        if (category && recipe.category?.value !== category) return false
        if (!term) return true
        return [recipe.title, recipe.description].some((field) => field?.toLowerCase().includes(term))
      })
  }, [recipes, search, category])

  const header = (
    <View className="gap-4 pb-4">
      <View className="gap-1 pt-2">
        <Text className="text-3xl font-bold tracking-tight">Recipes</Text>
        <Text className="text-sm text-muted-foreground">
          {recipes.length} {recipes.length === 1 ? 'recipe' : 'recipes'} in {user.family}
        </Text>
      </View>
      <View className="justify-center">
        <View className="absolute left-3 z-10">
          <Search color={THEME.mutedForeground} size={16} />
        </View>
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder="Search recipes"
          returnKeyType="search"
          clearButtonMode="while-editing"
          className="pl-9"
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
        {[{ label: 'All', value: null }, ...categories].map((item) => {
          const active = category === item.value
          return (
            <Button
              key={item.label}
              size="sm"
              variant={active ? 'default' : 'outline'}
              className="rounded-full"
              onPress={() => setCategory(item.value)}
            >
              <Text>{item.label}</Text>
            </Button>
          )
        })}
      </ScrollView>
      {error ? (
        <View className="flex-row items-center justify-between rounded-lg border border-destructive/40 bg-destructive/5 p-3">
          <Text className="flex-1 text-sm text-destructive">Couldn't load your recipes.</Text>
          <Button size="sm" variant="outline" onPress={loadRecipes}>
            <Text>Retry</Text>
          </Button>
        </View>
      ) : null}
    </View>
  )

  const empty =
    loading && recipes.length === 0 ? (
      <ActivityIndicator className="mt-16" color={THEME.mutedForeground} />
    ) : (
      <View className="mt-10 items-center gap-3 rounded-xl border border-dashed border-border p-8">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-muted">
          <ChefHat color={THEME.mutedForeground} size={22} />
        </View>
        <Text className="font-semibold">{recipes.length ? 'No matches' : 'No recipes yet'}</Text>
        <Text className="text-center text-sm text-muted-foreground">
          {recipes.length ? 'Try a different search or category.' : 'Tap + to add your first recipe.'}
        </Text>
      </View>
    )

  return (
    <Screen>
      <FlatList
        data={visible}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerClassName="px-4 pb-6"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshing={loading && recipes.length > 0}
        onRefresh={loadRecipes}
        renderItem={({ item }) => (
          <Card
            title={item.recipe.title}
            subTitle={item.recipe.description}
            imageUrl={item.recipe.image}
            category={item.recipe.category?.label}
            totalTime={totalMinutes(item.recipe)}
            onPress={() => navigation.navigate(route.RECIPE_DETAILS, item)}
          />
        )}
      />
    </Screen>
  )
}

export default RecipesScreen

import React, { useContext } from 'react'
import { Alert, Pressable, ScrollView, View } from 'react-native'
import { signOut } from 'firebase/auth'
import { BookOpen, CalendarDays, ChevronRight, LogOut, Pencil, Users } from 'lucide-react-native'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { Separator } from '@/components/ui/separator'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { auth } from '../../firebase'
import API from '../api/api'
import { renameAuthor as renameGroceryAuthor } from '../api/groceries'
import { renameAuthor as renamePlanAuthor } from '../api/mealPlan'
import AuthContext from '../auth/context'
import { saveDisplayName } from '../auth/preferences'
import PageHeader from '../components/PageHeader'
import Screen from '../components/Screen'
import { REQUIRE_LOGIN } from '../config/login'
import route from '../navigation/route'
import { promptText } from '../utility/menu'

function Row({ icon, title, detail, onPress, destructive }) {
  return (
    <Pressable onPress={onPress} className="flex-row items-center gap-3 px-4 py-3.5 active:bg-accent">
      <View className="h-8 w-8 items-center justify-center rounded-md bg-muted">
        <Icon as={icon} size={16} className={destructive ? 'text-destructive' : undefined} />
      </View>
      <View className="flex-1">
        <Text className={cn('font-medium', destructive && 'text-destructive')}>{title}</Text>
        {detail ? <Text className="text-sm text-muted-foreground">{detail}</Text> : null}
      </View>
      {!destructive ? <Icon as={ChevronRight} size={16} className="text-muted-foreground" /> : null}
    </Pressable>
  )
}

function AccountScreen({ navigation }) {
  const { user, setUser, recipes, setRecipes } = useContext(AuthContext)
  const initials = user.name.slice(0, 2).toUpperCase()

  // The name shown on recipes, plans and grocery items this person adds. Changing it
  // also updates everything they already added (the lists update live).
  const editName = () =>
    promptText({
      title: 'Your name',
      message: 'Shown to your family on recipes and grocery items you add.',
      defaultValue: user.name === 'Guest' ? '' : user.name,
      onSubmit: async (name) => {
        if (name === user.name) return
        setUser({ ...user, name })
        saveDisplayName(name)
        try {
          const [updatedRecipes] = await Promise.all([
            API.renameRecipeAuthor(user.family, user.id, name),
            renameGroceryAuthor(user.family, user.id, name),
            renamePlanAuthor(user.family, user.id, name),
          ])
          setRecipes(updatedRecipes)
        } catch (error) {
          Alert.alert(
            'Name saved',
            "Some of the things you added earlier still show your old name. Check your connection and save your name again to retry.",
          )
        }
      },
    })

  return (
    <Screen>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-4 pb-10">
        <PageHeader title="Account" />

        <Pressable onPress={editName} className="flex-row items-center gap-4 active:opacity-70">
          <Avatar alt={user.name} className="h-14 w-14">
            <AvatarFallback>
              <Text className="font-semibold">{initials}</Text>
            </AvatarFallback>
          </Avatar>
          <View className="flex-1">
            <Text className="text-lg font-semibold" numberOfLines={1}>
              {user.name}
            </Text>
            <Text className="text-sm text-muted-foreground" numberOfLines={1}>
              {user.email || `Family: ${user.family}`}
            </Text>
          </View>
          <Icon as={Pencil} size={16} className="text-muted-foreground" />
        </Pressable>

        {user.name === 'Guest' ? (
          <Pressable onPress={editName} className="rounded-xl border border-dashed border-border p-4 active:bg-accent">
            <Text className="font-medium">Add your name</Text>
            <Text className="text-sm text-muted-foreground">
              So your family can see who added recipes and grocery items.
            </Text>
          </Pressable>
        ) : null}

        <Card className="gap-0 overflow-hidden py-0">
          <Row
            icon={BookOpen}
            title="Recipes"
            detail={`${recipes.length} saved`}
            onPress={() => navigation.navigate(route.FEED, { screen: route.RECIPES })}
          />
          <Separator />
          <Row
            icon={CalendarDays}
            title="Meal plan"
            detail="Plan the week ahead"
            onPress={() => navigation.navigate(route.FEED, { screen: route.MEAL_PLAN, initial: false })}
          />
          <Separator />
          <Row icon={Users} title="Family" detail={user.family} onPress={() => navigation.navigate(route.FAMILY)} />
        </Card>

        {REQUIRE_LOGIN ? (
          <Card className="gap-0 overflow-hidden py-0">
            <Row icon={LogOut} title="Log out" destructive onPress={() => signOut(auth)} />
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  )
}

export default AccountScreen

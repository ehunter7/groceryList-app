import React from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { signOut } from 'firebase/auth'
import { BookOpen, CalendarDays, ChevronRight, House, LogOut, Pencil, UserRound, Users } from 'lucide-react-native'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { Separator } from '@/components/ui/separator'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { auth } from '../../firebase'
import { isPersonal, spaceLabel } from '../api/spaces'
import PageHeader from '../components/PageHeader'
import Screen from '../components/Screen'
import { REQUIRE_LOGIN } from '../config/login'
import route from '../navigation/route'
import { useRecipes } from '../recipes/RecipesContext'
import { useSpace } from '../spaces/SpaceContext'
import { useEditName } from '../spaces/useEditName'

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
  const { recipes } = useRecipes()
  const { space, spaces, me, nameIn } = useSpace()
  const editName = useEditName()
  const initials = me.name.slice(0, 2).toUpperCase()

  return (
    <Screen>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-4 pb-10">
        <PageHeader title="Account" />

        <View className="flex-row items-center gap-4">
          <Avatar alt={me.name} className="h-14 w-14">
            <AvatarFallback>
              <Text className="font-semibold">{initials}</Text>
            </AvatarFallback>
          </Avatar>
          <View className="flex-1">
            <Text className="text-lg font-semibold" numberOfLines={1}>
              {me.name}
            </Text>
            <Text className="text-sm text-muted-foreground" numberOfLines={1}>
              {me.email || `in ${spaceLabel(space)}`}
            </Text>
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-semibold">Your names</Text>
          <Text className="text-sm text-muted-foreground">
            Use a different name in each space. It shows on what you add there.
          </Text>
          <Card className="gap-0 overflow-hidden py-0">
            {spaces.map((s, index) => (
              <View key={s.id}>
                {index > 0 ? <Separator /> : null}
                <Pressable
                  onPress={() => editName(s)}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit your name in ${spaceLabel(s)}, now ${nameIn(s)}`}
                  className="flex-row items-center gap-3 px-4 py-3.5 active:bg-accent"
                >
                  <View className="h-8 w-8 items-center justify-center rounded-md bg-muted">
                    <Icon as={isPersonal(s) ? UserRound : House} size={16} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-medium" numberOfLines={1}>
                      {nameIn(s) === 'Guest' ? 'Add your name' : nameIn(s)}
                    </Text>
                    <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                      {spaceLabel(s)}
                    </Text>
                  </View>
                  <Icon as={Pencil} size={14} className="text-muted-foreground" />
                  <Text className="text-sm text-muted-foreground">Edit</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        </View>

        <Card className="gap-0 overflow-hidden py-0">
          <Row
            icon={BookOpen}
            title="Recipes"
            detail={`${recipes.length} in ${spaceLabel(space)}`}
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
          <Row
            icon={Users}
            title="Spaces & families"
            detail={`${spaces.length - 1 === 1 ? '1 family' : `${spaces.length - 1} families`} · invite codes`}
            onPress={() => navigation.navigate(route.FAMILY)}
          />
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

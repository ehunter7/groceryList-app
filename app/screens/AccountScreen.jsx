import React, { useContext } from 'react'
import { Pressable, View } from 'react-native'
import { signOut } from 'firebase/auth'
import { BookOpen, ChevronRight, LogOut, Users } from 'lucide-react-native'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Text } from '@/components/ui/text'
import { THEME } from '@/lib/theme'
import { auth } from '../../firebase'
import AuthContext from '../auth/context'
import Screen from '../components/Screen'
import { REQUIRE_LOGIN } from '../config/login'
import route from '../navigation/route'

function Row({ Icon, title, detail, onPress, destructive }) {
  const color = destructive ? THEME.destructive : THEME.foreground
  return (
    <Pressable onPress={onPress} className="flex-row items-center gap-3 px-4 py-3.5 active:bg-accent">
      <View className="h-8 w-8 items-center justify-center rounded-md bg-muted">
        <Icon color={color} size={16} />
      </View>
      <View className="flex-1">
        <Text className={destructive ? 'font-medium text-destructive' : 'font-medium'}>{title}</Text>
        {detail ? <Text className="text-sm text-muted-foreground">{detail}</Text> : null}
      </View>
      {!destructive ? <ChevronRight color={THEME.mutedForeground} size={16} /> : null}
    </Pressable>
  )
}

function AccountScreen({ navigation }) {
  const { user, recipes } = useContext(AuthContext)
  const name = REQUIRE_LOGIN ? user.email : 'Guest'
  const initials = name.slice(0, 2).toUpperCase()

  return (
    <Screen className="gap-6 px-4">
      <View className="gap-1 pt-2">
        <Text className="text-3xl font-bold tracking-tight">Account</Text>
      </View>

      <View className="flex-row items-center gap-4">
        <Avatar alt={name} className="h-14 w-14">
          <AvatarFallback>
            <Text className="font-semibold">{initials}</Text>
          </AvatarFallback>
        </Avatar>
        <View className="flex-1">
          <Text className="text-lg font-semibold" numberOfLines={1}>
            {name}
          </Text>
          <Text className="text-sm text-muted-foreground" numberOfLines={1}>
            Family: {user.family}
          </Text>
        </View>
      </View>

      <Card className="gap-0 overflow-hidden py-0">
        <Row
          Icon={BookOpen}
          title="Recipes"
          detail={`${recipes.length} saved`}
          onPress={() => navigation.navigate(route.FEED)}
        />
        <Separator />
        <Row
          Icon={Users}
          title="Family"
          detail="Join or switch family"
          onPress={() => navigation.navigate(route.FAMILY)}
        />
      </Card>

      {REQUIRE_LOGIN ? (
        <Card className="gap-0 overflow-hidden py-0">
          <Row Icon={LogOut} title="Log out" destructive onPress={() => signOut(auth)} />
        </Card>
      ) : null}
    </Screen>
  )
}

export default AccountScreen

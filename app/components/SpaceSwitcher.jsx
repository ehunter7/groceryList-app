import React from 'react'
import { Pressable } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { ChevronDown, House, UserRound } from 'lucide-react-native'

import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { isPersonal, spaceLabel } from '../api/spaces'
import route from '../navigation/route'
import { useSpace } from '../spaces/SpaceContext'
import { showMenu } from '../utility/menu'

// Small "Personal ▾" / "Hunter Family ▾" pill under the page header buttons. Picks which space's
// recipes, grocery list and meal plan the app shows.
function SpaceSwitcher() {
  const navigation = useNavigation()
  const { spaces, space, switchSpace } = useSpace()

  const openSpaces = () => navigation.navigate(route.ACCOUNT, { screen: route.FAMILY, initial: false })

  const open = () =>
    showMenu({
      title: 'Show recipes and lists for',
      options: [...spaces.map((s) => (s.id === space?.id ? `✓ ${spaceLabel(s)}` : spaceLabel(s))), 'Start or join a family…'],
      onSelect: (index) => (index < spaces.length ? switchSpace(spaces[index].id) : openSpaces()),
    })

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`Showing ${spaceLabel(space)}. Change space`}
      hitSlop={8}
      className="flex-row items-center max-w-[60%] gap-1 rounded-full bg-secondary px-2.5 py-1 active:opacity-70"
    >
      <Icon as={isPersonal(space) ? UserRound : House} size={12} className="text-secondary-foreground" />
      <Text className="shrink text-xs font-medium text-secondary-foreground" numberOfLines={1}>
        {spaceLabel(space)}
      </Text>
      <Icon as={ChevronDown} size={12} className="text-secondary-foreground" />
    </Pressable>
  )
}

export default SpaceSwitcher

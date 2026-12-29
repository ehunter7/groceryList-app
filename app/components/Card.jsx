import React from 'react'
import { View } from 'react-native'
import { Clock, UserRound } from 'lucide-react-native'

import { Badge } from '@/components/ui/badge'
import { Card as UICard } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import TiltCard from './effects/TiltCard'
import RecipeImage from './RecipeImage'

// Recipe tile for the list view: photo, title, description, category, time and author.
function Card({ title, subTitle, imageUrl, category, totalTime, addedBy, onPress }) {
  return (
    <TiltCard onPress={onPress} style={{ marginBottom: 16 }}>
      <UICard className="gap-0 overflow-hidden py-0">
        <RecipeImage uri={imageUrl} className="h-48 w-full" />
        <View className="gap-1.5 p-4">
          <Text className="text-lg font-semibold leading-tight" numberOfLines={2}>
            {title}
          </Text>
          {subTitle ? (
            <Text className="text-sm text-muted-foreground" numberOfLines={2}>
              {subTitle}
            </Text>
          ) : null}
          <View className="mt-2 flex-row flex-wrap items-center gap-x-3 gap-y-2">
            {category ? (
              <Badge variant="secondary">
                <Text>{category}</Text>
              </Badge>
            ) : null}
            {totalTime > 0 ? (
              <View className="flex-row items-center gap-1">
                <Icon as={Clock} size={13} className="text-muted-foreground" />
                <Text className="text-xs text-muted-foreground">{totalTime} min</Text>
              </View>
            ) : null}
            {addedBy ? (
              <View className="flex-row items-center gap-1">
                <Icon as={UserRound} size={13} className="text-muted-foreground" />
                <Text className="text-xs text-muted-foreground">{addedBy}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </UICard>
    </TiltCard>
  )
}

export default Card

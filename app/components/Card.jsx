import React from 'react'
import { Pressable, View } from 'react-native'
import { Clock } from 'lucide-react-native'

import { Badge } from '@/components/ui/badge'
import { Card as UICard } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import { THEME } from '@/lib/theme'
import RecipeImage from './RecipeImage'

// Recipe tile for the list: photo, title, description, category and total time.
function Card({ title, subTitle, imageUrl, category, totalTime, onPress }) {
  return (
    <Pressable onPress={onPress} className="mb-4 active:opacity-80">
      <UICard className="gap-0 overflow-hidden py-0">
        <RecipeImage uri={imageUrl} className="h-44 w-full" />
        <View className="gap-1.5 p-4">
          <Text className="text-lg font-semibold leading-tight" numberOfLines={2}>
            {title}
          </Text>
          {subTitle ? (
            <Text className="text-sm text-muted-foreground" numberOfLines={2}>
              {subTitle}
            </Text>
          ) : null}
          {category || totalTime > 0 ? (
            <View className="mt-2 flex-row items-center gap-2">
              {category ? (
                <Badge variant="secondary">
                  <Text>{category}</Text>
                </Badge>
              ) : null}
              {totalTime > 0 ? (
                <View className="flex-row items-center gap-1">
                  <Clock color={THEME.mutedForeground} size={13} />
                  <Text className="text-xs text-muted-foreground">{totalTime} min</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </UICard>
    </Pressable>
  )
}

export default Card

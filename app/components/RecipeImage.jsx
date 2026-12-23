import React, { useState } from 'react'
import { Image, View } from 'react-native'
import { ChefHat } from 'lucide-react-native'

import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

// Recipe photo with a neutral placeholder when there is no image, or it fails to load
// (older recipes saved phone-only file:// paths).
function RecipeImage({ uri, className, iconSize = 32 }) {
  const [failed, setFailed] = useState(false)
  const usable = uri && /^https?:\/\//.test(uri) && !failed

  return (
    <View className={cn('items-center justify-center overflow-hidden bg-muted', className)}>
      {usable ? (
        <Image source={{ uri }} onError={() => setFailed(true)} style={{ width: '100%', height: '100%' }} />
      ) : (
        <Icon as={ChefHat} size={iconSize} strokeWidth={1.5} className="text-muted-foreground" />
      )}
    </View>
  )
}

export default RecipeImage

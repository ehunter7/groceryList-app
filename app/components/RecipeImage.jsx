import React, { useState } from 'react'
import { Image, View } from 'react-native'
import { ChefHat } from 'lucide-react-native'

import { cn } from '@/lib/utils'
import { THEME } from '@/lib/theme'

// Recipe photo with a neutral placeholder when there is no image, or it fails to load
// (older recipes saved phone-only file:// paths).
function RecipeImage({ uri, className }) {
  const [failed, setFailed] = useState(false)
  const usable = uri && /^https?:\/\//.test(uri) && !failed

  return (
    <View className={cn('items-center justify-center overflow-hidden bg-muted', className)}>
      {usable ? (
        <Image source={{ uri }} onError={() => setFailed(true)} style={{ width: '100%', height: '100%' }} />
      ) : (
        <ChefHat color={THEME.mutedForeground} size={32} strokeWidth={1.5} />
      )}
    </View>
  )
}

export default RecipeImage

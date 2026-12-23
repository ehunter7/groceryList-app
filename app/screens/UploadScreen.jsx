import React from 'react'
import { ActivityIndicator, Modal, View } from 'react-native'
import LottieView from 'lottie-react-native'

import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'

// Full-screen overlay while a recipe saves; plays a check mark when done.
export default function UploadScreen({ onDone, progress = 0, visible = false }) {
  const colors = useThemeColors()
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 items-center justify-center bg-black/40">
        <View className="w-56 items-center gap-3 rounded-xl bg-background p-6">
          {progress < 1 ? (
            <>
              <ActivityIndicator color={colors.foreground} />
              <Text className="text-sm text-muted-foreground">Saving recipe…</Text>
            </>
          ) : (
            <>
              <LottieView
                autoPlay
                loop={false}
                onAnimationFinish={onDone}
                source={require('../assets/animations/done.json')}
                style={{ width: 96, height: 96 }}
              />
              <Text className="font-semibold">Saved</Text>
            </>
          )}
        </View>
      </View>
    </Modal>
  )
}

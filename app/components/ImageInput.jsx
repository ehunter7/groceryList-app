import React from 'react'
import { Alert, Image, Pressable, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { ImagePlus, X } from 'lucide-react-native'

import { Text } from '@/components/ui/text'
import { Icon } from '@/components/ui/icon'

// Wide photo slot: tap to pick from the library, X to remove.
export default function ImageInput({ imageUri, onChangeImage }) {
  const selectImage = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!granted) {
      Alert.alert('Photos access needed', 'Allow photo access in Settings to add a picture.')
      return
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.5,
      })
      if (!result.canceled) onChangeImage(result.assets[0].uri)
    } catch (error) {
      Alert.alert('Could not open photos', 'Please try again.')
    }
  }

  if (imageUri) {
    return (
      <View className="h-52 w-full overflow-hidden rounded-xl border border-border">
        <Image source={{ uri: imageUri }} style={{ width: '100%', height: '100%' }} />
        <Pressable
          onPress={() => onChangeImage('')}
          accessibilityLabel="Remove photo"
          className="absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-black/60"
        >
          <X color="white" size={16} />
        </Pressable>
      </View>
    )
  }

  return (
    <Pressable
      onPress={selectImage}
      className="h-40 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 active:bg-muted"
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-background">
        <Icon as={ImagePlus} size={20} className="text-muted-foreground" />
      </View>
      <Text className="text-sm font-medium">Add a photo</Text>
      <Text className="text-xs text-muted-foreground">Optional</Text>
    </Pressable>
  )
}

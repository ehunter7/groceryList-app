import React, { useContext } from 'react'
import { Alert, ScrollView, View } from 'react-native'
import * as Yup from 'yup'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Users } from 'lucide-react-native'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import { Icon } from '@/components/ui/icon'
import API from '../api/api'
import AuthContext from '../auth/context'
import AppForm from '../components/forms/AppForm'
import FormField from '../components/forms/FormField'
import SubmitButton from '../components/forms/SubmitButton'
import Screen from '../components/Screen'
import { GUEST_FAMILY_KEY, REQUIRE_LOGIN } from '../config/login'

const validationSchemas = Yup.object().shape({
  name: Yup.string().trim().required().label('Family name'),
  password: Yup.string().required().min(4).label('Password'),
})

function FamilyScreen() {
  const { user, setUser, setRecipes } = useContext(AuthContext)

  const handleSubmit = async (familyInfo, { resetForm }) => {
    try {
      const familyName = await API.addFamily({ ...familyInfo, name: familyInfo.name.trim() })
      setUser({ ...user, family: familyName })
      if (!REQUIRE_LOGIN) await AsyncStorage.setItem(GUEST_FAMILY_KEY, familyName)
      setRecipes(await API.getRecipes(familyName))
      resetForm()
      Alert.alert('Family updated', `You're now in ${familyName}.`)
    } catch (error) {
      Alert.alert('Could not join family', error.message)
    }
  }

  return (
    <Screen edges={[]}>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 p-4" keyboardShouldPersistTaps="handled">
        <Card className="flex-row items-center gap-4 px-6">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
            <Icon as={Users} size={18} />
          </View>
          <View className="flex-1">
            <Text className="text-sm text-muted-foreground">Current family</Text>
            <Text className="text-lg font-semibold" numberOfLines={1}>
              {user.family}
            </Text>
          </View>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Join or create a family</CardTitle>
            <CardDescription>
              Enter an existing family's name and password to share its recipes, or pick a new name to start one.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AppForm
              initialValues={{ name: '', password: '' }}
              onSubmit={handleSubmit}
              validationSchema={validationSchemas}
            >
              <View className="gap-4">
                <FormField
                  name="name"
                  label="Family name"
                  placeholder="The Hunters"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <FormField
                  name="password"
                  label="Password"
                  placeholder="At least 4 characters"
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry
                  textContentType="password"
                />
                <SubmitButton title="Continue" className="mt-2" />
              </View>
            </AppForm>
          </CardContent>
        </Card>
      </ScrollView>
    </Screen>
  )
}

export default FamilyScreen

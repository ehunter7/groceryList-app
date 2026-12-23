import React from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import AppForm from './forms/AppForm'
import FormField from './forms/FormField'
import SubmitButton from './forms/SubmitButton'
import Screen from './Screen'

// Email + password card shared by the login and register screens.
function AuthForm({ title, description, submitTitle, validationSchema, onSubmit }) {
  return (
    <Screen edges={[]}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="flex-grow justify-center p-4" keyboardShouldPersistTaps="handled">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
              <AppForm initialValues={{ email: '', password: '' }} onSubmit={onSubmit} validationSchema={validationSchema}>
                <View className="gap-4">
                  <FormField
                    name="email"
                    label="Email"
                    placeholder="you@example.com"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    textContentType="emailAddress"
                  />
                  <FormField
                    name="password"
                    label="Password"
                    placeholder="At least 6 characters"
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry
                    textContentType="password"
                  />
                  <SubmitButton title={submitTitle} className="mt-2" />
                </View>
              </AppForm>
            </CardContent>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

export default AuthForm

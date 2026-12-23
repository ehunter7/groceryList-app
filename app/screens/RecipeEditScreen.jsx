import React, { useContext, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { useFormikContext } from 'formik'
import * as Yup from 'yup'
import { Plus, X } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Text } from '@/components/ui/text'
import { Textarea } from '@/components/ui/textarea'
import { THEME } from '@/lib/theme'
import API from '../api/api'
import AuthContext from '../auth/context'
import AppForm from '../components/forms/AppForm'
import FormField from '../components/forms/FormField'
import FormImagePicker from '../components/forms/FormImagePicker'
import SubmitButton from '../components/forms/SubmitButton'
import Screen from '../components/Screen'
import { categories } from '../config/categories'
import route from '../navigation/route'
import UploadScreen from './UploadScreen'

const validationSchema = Yup.object().shape({
  title: Yup.string().trim().required('Give your recipe a name').label('Title'),
  description: Yup.string().label('Description'),
  category: Yup.object().nullable().label('Category'),
  image: Yup.string().label('Image'),
})

const initialValues = {
  title: '',
  description: '',
  category: null,
  image: '',
  prepTime: '',
  cookTime: '',
}

const emptyStep = (step) => ({ step, content: '' })
// Keep step numbers 1..n after a row is removed.
const renumber = (list) => list.map((item, index) => ({ ...item, step: index + 1 }))

function CategoryField() {
  const { values, setFieldValue } = useFormikContext()
  return (
    <View className="gap-2">
      <Label>Category</Label>
      <View className="flex-row flex-wrap gap-2">
        {categories.map(({ label, value, Icon }) => {
          const active = values.category?.value === value
          return (
            <Button
              key={value}
              size="sm"
              variant={active ? 'default' : 'outline'}
              className="rounded-full"
              onPress={() => setFieldValue('category', active ? null : { label, value })}
            >
              <Icon color={active ? THEME.primaryForeground : THEME.foreground} size={14} />
              <Text>{label}</Text>
            </Button>
          )
        })}
      </View>
    </View>
  )
}

// Editable list of ingredients or steps with add/remove.
function StepList({ title, description, items, setItems, placeholder, multiline, addLabel }) {
  const Field = multiline ? Textarea : Input
  const update = (index, content) =>
    setItems((list) => list.map((item, i) => (i === index ? { ...item, content } : item)))
  const remove = (index) =>
    setItems((list) => (list.length === 1 ? [emptyStep(1)] : renumber(list.filter((_, i) => i !== index))))

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="gap-3">
        {items.map((item, index) => (
          <View key={index} className="flex-row items-start gap-2">
            <View className="mt-2.5 h-5 w-5 items-center justify-center rounded-full bg-muted">
              <Text className="text-xs font-medium text-muted-foreground">{index + 1}</Text>
            </View>
            <Field
              value={item.content}
              onChangeText={(text) => update(index, text)}
              placeholder={placeholder}
              maxLength={1000}
              returnKeyType={multiline ? 'default' : 'done'}
              numberOfLines={multiline ? 4 : undefined}
              className={multiline ? 'min-h-20 flex-1' : 'flex-1'}
            />
            <Pressable
              onPress={() => remove(index)}
              accessibilityLabel={`Remove ${title.toLowerCase()} ${index + 1}`}
              className="mt-1.5 h-8 w-8 items-center justify-center rounded-md active:bg-accent"
            >
              <X color={THEME.mutedForeground} size={16} />
            </Pressable>
          </View>
        ))}
        <Button
          variant="outline"
          className="mt-1"
          onPress={() => setItems((list) => [...list, emptyStep(list.length + 1)])}
        >
          <Plus color={THEME.foreground} size={16} />
          <Text>{addLabel}</Text>
        </Button>
      </CardContent>
    </Card>
  )
}

function RecipeEditScreen({ navigation }) {
  const [instructions, setInstructions] = useState([emptyStep(1)])
  const [ingredients, setIngredients] = useState([emptyStep(1)])
  const [uploadVisible, setUploadVisible] = useState(false)
  const [progress, setProgress] = useState(0)
  const { user, setRecipes } = useContext(AuthContext)

  const handleSubmit = async (recipe, { resetForm }) => {
    setProgress(0)
    setUploadVisible(true)

    try {
      const recipes = await API.addRecipe(
        {
          ...recipe,
          title: recipe.title.trim(),
          // Skip rows left blank so the recipe doesn't show empty steps
          ingredients: renumber(ingredients.filter((item) => item.content.trim())),
          instructions: renumber(instructions.filter((item) => item.content.trim())),
        },
        user.family,
      )
      setRecipes(recipes)
      setProgress(1)
      resetForm()
      setIngredients([emptyStep(1)])
      setInstructions([emptyStep(1)])
    } catch (error) {
      setUploadVisible(false)
      Alert.alert('Could not save recipe', 'Please try again.')
    }
  }

  const handleDone = () => {
    setUploadVisible(false)
    navigation.navigate(route.FEED)
  }

  return (
    <Screen>
      <UploadScreen onDone={handleDone} progress={progress} visible={uploadVisible} />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AppForm initialValues={initialValues} onSubmit={handleSubmit} validationSchema={validationSchema}>
          <ScrollView
            contentContainerClassName="gap-6 px-4 pb-10"
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <View className="gap-1 pt-2">
              <Text className="text-3xl font-bold tracking-tight">New recipe</Text>
              <Text className="text-sm text-muted-foreground">Only the name is required.</Text>
            </View>

            <FormImagePicker name="image" />

            <View className="gap-4">
              <FormField name="title" label="Name" placeholder="Grandma's lasagna" maxLength={255} />
              <FormField
                name="description"
                label="Description"
                placeholder="A short note about this recipe"
                maxLength={500}
                multiline
                numberOfLines={3}
              />
              <CategoryField />
              <View className="flex-row gap-3">
                <FormField
                  name="prepTime"
                  label="Prep (min)"
                  placeholder="15"
                  keyboardType="number-pad"
                  maxLength={3}
                  className="flex-1"
                />
                <FormField
                  name="cookTime"
                  label="Cook (min)"
                  placeholder="30"
                  keyboardType="number-pad"
                  maxLength={3}
                  className="flex-1"
                />
              </View>
            </View>

            <StepList
              title="Ingredients"
              description="One per line, with amounts."
              items={ingredients}
              setItems={setIngredients}
              placeholder="2 cups flour"
              addLabel="Add ingredient"
            />

            <StepList
              title="Instructions"
              description="Each step in order."
              items={instructions}
              setItems={setInstructions}
              placeholder="Describe this step"
              addLabel="Add step"
              multiline
            />

            <SubmitButton title="Save recipe" />
          </ScrollView>
        </AppForm>
      </KeyboardAvoidingView>
    </Screen>
  )
}

export default RecipeEditScreen

import React, { useLayoutEffect, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { useFormikContext } from 'formik'
import * as Yup from 'yup'
import { Plus, X } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Text } from '@/components/ui/text'
import { Textarea } from '@/components/ui/textarea'
import { useThemeColors } from '@/lib/theme'
import API from '../api/api'
import AppForm from '../components/forms/AppForm'
import FormField from '../components/forms/FormField'
import FormImagePicker from '../components/forms/FormImagePicker'
import SubmitButton from '../components/forms/SubmitButton'
import Screen from '../components/Screen'
import { categories } from '../config/categories'
import route from '../navigation/route'
import { useSpace } from '../spaces/SpaceContext'
import { useWithName } from '../spaces/useEditName'
import UploadScreen from './UploadScreen'

const validationSchema = Yup.object().shape({
  title: Yup.string().trim().required('Give your recipe a name').label('Title'),
  description: Yup.string().label('Description'),
  category: Yup.object().nullable().label('Category'),
  image: Yup.string().label('Image'),
})

const emptyStep = (step) => ({ step, content: '' })
// Keep step numbers 1..n after a row is removed.
const renumber = (list) => list.map((item, index) => ({ ...item, step: index + 1 }))
const stepsOrEmpty = (list) => (list?.length ? renumber(list) : [emptyStep(1)])

const formValues = (recipe = {}) => ({
  title: recipe.title ?? '',
  description: recipe.description ?? '',
  category: recipe.category ? { label: recipe.category.label, value: recipe.category.value } : null,
  image: recipe.image ?? '',
  prepTime: recipe.prepTime ? String(recipe.prepTime) : '',
  cookTime: recipe.cookTime ? String(recipe.cookTime) : '',
})

function CategoryField() {
  const { values, setFieldValue } = useFormikContext()
  return (
    <View className="gap-2">
      <Label>Category</Label>
      <View className="flex-row flex-wrap gap-2">
        {categories.map(({ label, value, Icon: CategoryIcon }) => {
          const active = values.category?.value === value
          return (
            <Button
              key={value}
              size="sm"
              variant={active ? 'default' : 'outline'}
              className="rounded-full"
              onPress={() => setFieldValue('category', active ? null : { label, value })}
            >
              <Icon as={CategoryIcon} size={14} />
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
  const colors = useThemeColors()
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
              placeholderTextColor={colors.mutedForeground}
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
              <Icon as={X} size={16} className="text-muted-foreground" />
            </Pressable>
          </View>
        ))}
        <Button
          variant="outline"
          className="mt-1"
          onPress={() => setItems((list) => [...list, emptyStep(list.length + 1)])}
        >
          <Icon as={Plus} size={16} />
          <Text>{addLabel}</Text>
        </Button>
      </CardContent>
    </Card>
  )
}

// What to look at before saving an imported recipe.
const draftNote = (draft) => {
  const missing = [
    !draft.title && 'a name',
    !draft.ingredients.length && 'ingredients',
    !draft.instructions.length && 'instructions',
  ].filter(Boolean)
  return missing.length
    ? `Couldn't find ${missing.join(' or ')}. Add what's missing, and check the rest before saving.`
    : 'Check everything looks right, then save.'
}

// Adds a recipe, or edits one when opened with { entry } (only offered to its author).
// Opened with { draft }, it starts from an imported recipe that isn't saved yet.
function RecipeEditScreen({ navigation, route: screenRoute }) {
  const editing = screenRoute.params?.entry
  const draft = screenRoute.params?.draft
  const initial = editing?.recipe ?? draft
  const [instructions, setInstructions] = useState(stepsOrEmpty(initial?.instructions))
  const [ingredients, setIngredients] = useState(stepsOrEmpty(initial?.ingredients))
  const [uploadVisible, setUploadVisible] = useState(false)
  const [progress, setProgress] = useState(0)
  const [saved, setSaved] = useState(null)
  const { space, spaceId } = useSpace()
  const withName = useWithName()

  useLayoutEffect(() => {
    navigation.setOptions({ title: editing ? 'Edit recipe' : draft ? 'Check recipe' : 'New recipe' })
  }, [editing, draft])

  const handleSubmit = async (values) => {
    const recipe = {
      ...values,
      title: values.title.trim(),
      // Skip rows left blank so the recipe doesn't show empty steps
      ingredients: renumber(ingredients.filter((item) => item.content.trim())),
      instructions: renumber(instructions.filter((item) => item.content.trim())),
      // Where an imported recipe came from
      ...(initial?.sourceUrl ? { sourceUrl: initial.sourceUrl } : {}),
    }

    // A new recipe shows who added it, so a guest is asked for a name first.
    if (editing) await save(recipe)
    else await withName(space, (author) => save(recipe, author))
  }

  const save = async (recipe, author) => {
    setProgress(0)
    setUploadVisible(true)
    try {
      const entry = editing
        ? await API.updateRecipe(spaceId, editing, recipe)
        : await API.addRecipe(spaceId, recipe, author)
      setSaved(editing ? entry : null)
      setProgress(1)
    } catch (error) {
      setUploadVisible(false)
      // The photo is uploaded first, so a storage error means nothing was saved yet.
      // Offer to keep the recipe without the new photo (when editing, keep the old one).
      if (String(error.code).startsWith('storage/')) {
        const previous = editing?.recipe.image
        const fallbackImage = previous && /^https?:\/\//.test(previous) ? previous : ''
        Alert.alert(
          "Photo couldn't be uploaded",
          fallbackImage
            ? 'Save your changes and keep the previous photo?'
            : 'Save the recipe without a photo? You can add one later by editing it.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: fallbackImage ? 'Save, keep old photo' : 'Save without photo', onPress: () => save({ ...recipe, image: fallbackImage }, author) },
          ],
        )
        return
      }
      Alert.alert('Could not save recipe', error.message || 'Please try again.')
    }
  }

  // After the check-mark animation: back to the updated recipe, or to the list.
  const handleDone = () => {
    setUploadVisible(false)
    if (saved) navigation.popTo(route.RECIPE_DETAILS, saved)
    else navigation.popTo(route.RECIPES)
  }

  return (
    <Screen edges={[]}>
      <UploadScreen onDone={handleDone} progress={progress} visible={uploadVisible} />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AppForm initialValues={formValues(initial)} onSubmit={handleSubmit} validationSchema={validationSchema}>
          <ScrollView
            className="flex-1"
            contentContainerClassName="gap-6 px-4 pb-10 pt-4"
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            {!editing ? (
              <Text className="text-sm text-muted-foreground">
                {draft ? draftNote(draft) : 'Only the name is required.'}
              </Text>
            ) : null}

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

            <SubmitButton title={editing ? 'Save changes' : 'Save recipe'} />
          </ScrollView>
        </AppForm>
      </KeyboardAvoidingView>
    </Screen>
  )
}

export default RecipeEditScreen

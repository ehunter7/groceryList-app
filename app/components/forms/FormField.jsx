import React from 'react'
import { View } from 'react-native'
import { useFormikContext } from 'formik'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Text } from '@/components/ui/text'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

// Label + shadcn Input (or Textarea when multiline) bound to a Formik field.
function FormField({ name, label, multiline, className, ...inputProps }) {
  const { setFieldTouched, setFieldValue, values, errors, touched } = useFormikContext()
  const showError = touched[name] && errors[name]
  const Field = multiline ? Textarea : Input
  const value = values[name]

  return (
    <View className={cn('gap-2', className)}>
      {label ? <Label nativeID={`${name}-label`}>{label}</Label> : null}
      <Field
        aria-labelledby={`${name}-label`}
        value={value === undefined || value === null ? '' : String(value)}
        onChangeText={(text) => setFieldValue(name, text)}
        onBlur={() => setFieldTouched(name)}
        returnKeyType={multiline ? 'default' : 'done'}
        className={showError ? 'border-destructive' : undefined}
        {...inputProps}
      />
      {showError ? <Text className="text-sm text-destructive">{errors[name]}</Text> : null}
    </View>
  )
}

export default FormField

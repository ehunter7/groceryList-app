import React from 'react'
import { useFormikContext } from 'formik'

import ImageInput from '../ImageInput'

export default function FormImagePicker({ name }) {
  const { setFieldValue, values } = useFormikContext()

  return <ImageInput imageUri={values[name]} onChangeImage={(uri) => setFieldValue(name, uri)} />
}

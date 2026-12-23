import React from 'react'
import { useFormikContext } from 'formik'

import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'

function SubmitButton({ title, className, size = 'lg' }) {
  const { handleSubmit, isSubmitting } = useFormikContext()

  return (
    <Button size={size} className={cn('w-full', className)} disabled={isSubmitting} onPress={handleSubmit}>
      <Text>{isSubmitting ? 'Saving…' : title}</Text>
    </Button>
  )
}

export default SubmitButton

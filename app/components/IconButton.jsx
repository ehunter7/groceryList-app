import React from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// Round outline button holding a single icon (header actions).
function IconButton({ className, variant = 'outline', ...props }) {
  return <Button size="icon" variant={variant} className={cn('h-9 w-9 rounded-full', className)} {...props} />
}

export default IconButton

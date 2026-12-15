
import { Slot } from '@radix-ui/react-slot'
import type { ComponentProps } from 'react'

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger'
  size?: 'small'
  asChild?: boolean
}

export function Button({ variant = 'primary', size, className, asChild, ...props }: ButtonProps) {
  const Component = asChild ? Slot : 'button'
  const classes = ['button', 'button-' + variant, size && 'button-small', className].filter(Boolean).join(' ')
  return <Component className={classes} {...props} />
}


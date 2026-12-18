import { createLink } from '@tanstack/react-router';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, Ref } from 'react';

/**
 * Pressable button (ADR 0004): a darker bottom edge that collapses when pressed.
 * `Button` is a real <button>; `ButtonLink` is a type-safe router link with the same look.
 */

export type ButtonVariant = 'primary' | 'secondary';

const BASE =
  'inline-flex h-13 select-none items-center justify-center gap-2 rounded-button px-5 font-black uppercase tracking-wide no-underline transition-transform duration-75 active:translate-y-1 motion-reduce:transition-none disabled:cursor-not-allowed disabled:active:translate-y-0';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-[17px] text-white shadow-[0_4px_0_var(--primary-strong)] active:shadow-none disabled:bg-subtle disabled:text-muted disabled:shadow-none',
  secondary:
    'border-2 border-b-4 border-border bg-surface text-[15px] text-text active:border-b-2 disabled:text-muted',
};

function buttonClasses(variant: ButtonVariant, fullWidth = false): string {
  return [BASE, VARIANTS[variant], fullWidth ? 'w-full' : ''].join(' ').trim();
}

interface ButtonOwnProps {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

type ButtonProps = ButtonOwnProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & { ref?: Ref<HTMLButtonElement> };

export function Button({
  variant = 'primary',
  fullWidth = false,
  type = 'button',
  ...rest
}: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, fullWidth)} {...rest} />;
}

type ButtonAnchorProps = ButtonOwnProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'> & { ref?: Ref<HTMLAnchorElement> };

function ButtonAnchor({
  variant = 'primary',
  fullWidth = false,
  children,
  ...rest
}: ButtonAnchorProps) {
  return (
    <a className={buttonClasses(variant, fullWidth)} {...rest}>
      {children}
    </a>
  );
}

export const ButtonLink = createLink(ButtonAnchor);

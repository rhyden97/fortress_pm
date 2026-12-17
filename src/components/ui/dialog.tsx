import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

function Dialog(props: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger(props: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  mobileSheet = false,
  fullScreenOnMobile = false,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
  mobileSheet?: boolean
  fullScreenOnMobile?: boolean
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop
        data-slot="dialog-backdrop"
        className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
      />
      <DialogPrimitive.Viewport
        className={cn(
          "fixed inset-0 z-50 flex justify-center",
          mobileSheet || fullScreenOnMobile
            ? "items-end p-0 sm:items-center sm:p-4"
            : "items-center p-4"
        )}
      >
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className={cn(
            "relative flex w-full max-w-lg flex-col gap-4 border-[length:var(--border-width)] border-border bg-popover px-[var(--space-card)] pb-[var(--space-card)] pt-[calc(var(--space-card)+var(--safe-top))] text-popover-foreground shadow-lg outline-none transition-[opacity,transform] duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
            fullScreenOnMobile
              ? "h-[100dvh] max-h-[100dvh] overflow-y-auto rounded-none pb-[calc(var(--space-card)+env(safe-area-inset-bottom,0px))] data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full sm:h-auto sm:max-h-[85dvh] sm:rounded-xl sm:pb-[var(--space-card)] sm:data-[starting-style]:translate-y-0 sm:data-[starting-style]:scale-95 sm:data-[ending-style]:translate-y-0 sm:data-[ending-style]:scale-95"
              : mobileSheet
                ? "max-h-[85dvh] overflow-y-auto rounded-t-2xl pb-[calc(var(--space-card)+env(safe-area-inset-bottom,0px))] data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full sm:rounded-xl sm:pb-[var(--space-card)] sm:data-[starting-style]:translate-y-0 sm:data-[starting-style]:scale-95 sm:data-[ending-style]:translate-y-0 sm:data-[ending-style]:scale-95"
                : "rounded-xl data-[starting-style]:scale-95 data-[ending-style]:scale-95",
            className
          )}
          {...props}
        >
          {children}
          {showCloseButton ? (
            <DialogPrimitive.Close
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Close dialog"
                  className="absolute top-3 right-3 text-muted-foreground"
                />
              }
            >
              <XIcon />
            </DialogPrimitive.Close>
          ) : null}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5 pr-6 text-left", className)}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-display text-lg leading-none font-semibold tracking-tight",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
}

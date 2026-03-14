import * as React from "react"
import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircle2Icon,
  InfoIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type ToastTone = "default" | "success" | "warning" | "destructive"

export interface ToastInputOptions {
  id?: string
  title?: React.ReactNode
  description?: React.ReactNode
  timeout?: number
  type?: ToastTone
  actionProps?: React.ComponentPropsWithoutRef<"button">
}

export const toastManager = ToastPrimitive.createToastManager()

export const toast = {
  add: (options: ToastInputOptions) => toastManager.add(options),
  success: (
    title: React.ReactNode,
    options?: Omit<ToastInputOptions, "title" | "type">
  ) =>
    toastManager.add({
      ...options,
      title,
      type: "success",
    }),
  error: (
    title: React.ReactNode,
    options?: Omit<ToastInputOptions, "title" | "type">
  ) =>
    toastManager.add({
      ...options,
      title,
      type: "destructive",
    }),
  warning: (
    title: React.ReactNode,
    options?: Omit<ToastInputOptions, "title" | "type">
  ) =>
    toastManager.add({
      ...options,
      title,
      type: "warning",
    }),
  close: (id?: string) => toastManager.close(id),
  promise: toastManager.promise.bind(toastManager),
}

function getToneStyles(type?: string) {
  switch (type) {
    case "success":
      return {
        rootClass: "border-success bg-success text-success-foreground",
        Icon: CheckCircle2Icon,
      }
    case "destructive":
    case "error":
      return {
        rootClass:
          "border-destructive bg-destructive text-destructive-foreground",
        Icon: AlertCircleIcon,
      }
    case "warning":
      return {
        rootClass: "border-warning bg-warning text-warning-foreground",
        Icon: AlertTriangleIcon,
      }
    default:
      return {
        rootClass: "border-primary bg-primary text-primary-foreground",
        Icon: InfoIcon,
      }
  }
}

function ToastViewportRenderer() {
  const { toasts } = ToastPrimitive.useToastManager()

  return (
    <ToastPrimitive.Portal>
      <ToastPrimitive.Viewport
        data-slot="toast-viewport"
        className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2 outline-none max-sm:right-3 max-sm:bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] max-sm:max-w-[calc(100vw-1.5rem)]"
      >
        {toasts.map((item) => {
          const { rootClass, Icon } = getToneStyles(item.type)
          return (
            <ToastPrimitive.Root
              key={item.id}
              toast={item}
              data-slot="toast-root"
              className={cn(
                "relative flex items-start gap-3 rounded-xl border-[length:var(--border-width)] p-3.5 shadow-lg transition-[opacity,transform] duration-200 data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0 data-[limited]:opacity-0",
                rootClass
              )}
            >
              <Icon className="mt-0.5 size-4 shrink-0" />
              <ToastPrimitive.Content className="flex min-w-0 flex-1 flex-col gap-1">
                {item.title ? (
                  <ToastPrimitive.Title
                    data-slot="toast-title"
                    className="text-sm leading-snug font-semibold text-current"
                  />
                ) : null}
                {item.description ? (
                  <ToastPrimitive.Description
                    data-slot="toast-description"
                    className="text-xs leading-relaxed opacity-80"
                  />
                ) : null}
                {item.actionProps ? (
                  <div className="pt-1">
                    <ToastPrimitive.Action
                      render={<Button variant="outline" size="sm" />}
                    />
                  </div>
                ) : null}
              </ToastPrimitive.Content>
              <ToastPrimitive.Close
                aria-label="Dismiss notification"
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="-mt-1 -mr-1 size-6 text-current opacity-70 hover:bg-transparent hover:opacity-100"
                  />
                }
              >
                <XIcon />
              </ToastPrimitive.Close>
            </ToastPrimitive.Root>
          )
        })}
      </ToastPrimitive.Viewport>
    </ToastPrimitive.Portal>
  )
}

export interface ToasterProps {
  timeout?: number
  limit?: number
  children?: React.ReactNode
}

function Toaster({ timeout = 4500, limit = 4, children }: ToasterProps) {
  return (
    <ToastPrimitive.Provider
      toastManager={toastManager}
      timeout={timeout}
      limit={limit}
    >
      {children}
      <ToastViewportRenderer />
    </ToastPrimitive.Provider>
  )
}

export { Toaster }

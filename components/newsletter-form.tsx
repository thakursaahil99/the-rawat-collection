"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/ui/button";

export function NewsletterForm() {
  const [sent, setSent] = React.useState(false);

  return (
    <div className="flex min-h-11 w-full max-w-md justify-center">
      <AnimatePresence mode="wait" initial={false}>
        {sent ? (
          <motion.p
            key="sent"
            role="status"
            initial={{ opacity: 0, scale: 0.9, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="flex items-center gap-2 text-sm font-medium"
          >
            <span className="grid size-7 place-items-center rounded-full bg-foreground text-background">
              <Check className="size-4" aria-hidden="true" />
            </span>
            Thanks! You&apos;re on the list.
          </motion.p>
        ) : (
          <motion.form
            key="form"
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="flex w-full flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              setSent(true);
            }}
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              placeholder="you@example.com"
              className="h-11 flex-1 rounded-lg border border-input bg-background px-4 text-sm outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button type="submit" size="lg" className="h-11 px-5 transition-transform active:scale-95">
              Subscribe
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

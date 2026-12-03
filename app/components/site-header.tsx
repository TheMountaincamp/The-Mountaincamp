"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "@/app/components/locale-link"
import { motion, AnimatePresence } from "framer-motion"
import { Menu, X } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import LanguageSwitcher from "@/app/components/language-switcher"
import { tx } from "@/app/lib/texts"

interface SiteHeaderProps {
  transparent?: boolean
}

export default function SiteHeader({ transparent = true }: SiteHeaderProps) {
  const { t, language } = useLanguage()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleMenuToggle = () => {
    setMobileMenuOpen(!mobileMenuOpen)
  }

  const navItems = [
    { key: "about", href: "/#about", label: t("about") },
    { key: "experience", href: "/#experience", label: t("experience") },
    { key: "house", href: "/house", label: t("house") },
    { key: "trails", href: "/trails", label: t("trails") },
    { key: "trainingsplan", href: "/trainingsplan", label: tx(language, "nav.trainingsplan", "Trainingsplan", "Training plan"), wideOnly: true },
    { key: "testimonials", href: "/#testimonials", label: t("testimonials") },
    { key: "transport", href: "/bus-departures", label: "Transport" },
  ]

  return (
    <>
      <header
        className={`absolute top-0 z-50 w-full ${transparent ? "bg-transparent" : "bg-black/80 backdrop-blur-sm"
          }`}
      >
        <div className="container flex h-20 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center">
            <div className="relative h-7 w-24 md:h-14 md:w-[200px]">
              <Image
                src="/images/mountaincamp-logo-white.png"
                alt="Mountaincamp Logo"
                fill
                className="object-contain"
                priority
                sizes="(max-width: 768px) 96px, 200px"
              />
            </div>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-6">
            {navItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={`text-sm font-medium uppercase hover:text-primary transition-colors text-white whitespace-nowrap ${"wideOnly" in item && item.wideOnly ? "hidden lg:inline" : ""}`}
              >
                {item.label}
              </Link>
            ))}
            <LanguageSwitcher />
          </nav>

          {/* Mobile menu button */}
          <div className="flex items-center">
            <button
              className="md:hidden flex items-center justify-center w-12 h-12"
              onClick={handleMenuToggle}
              aria-label="Open menu"
              type="button"
            >
              <Menu className="h-7 w-7 text-white" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className="fixed inset-0 bg-black z-50 flex flex-col"
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{
              type: "spring",
              damping: 30,
              stiffness: 300,
              mass: 0.8,
            }}
          >
            <div className="container flex justify-between items-center h-20">
              <Image
                src="/images/mountaincamp-logo-white.png"
                alt="Mountaincamp Logo"
                width={96}
                height={19}
                className="h-7 w-auto"
                sizes="96px"
              />
              <motion.button
                onClick={handleMenuToggle}
                aria-label="Close menu"
                className="w-12 h-12 flex items-center justify-center"
                type="button"
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.1 }}
              >
                <X className="h-7 w-7 text-white" />
              </motion.button>
            </div>

            <div className="flex flex-col items-center justify-center flex-1 gap-12 py-8">
              {navItems.map((item, index) => (
                <motion.div
                  key={item.key}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                >
                  <Link
                    href={item.href}
                    className="text-2xl font-bold text-white hover:text-primary transition-colors py-4 px-8"
                    onClick={handleMenuToggle}
                  >
                    {item.label}
                  </Link>
                </motion.div>
              ))}

              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6, duration: 0.5 }}
              >
                <LanguageSwitcher />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

import type { Config } from "tailwindcss";

export default {
    darkMode: ["class"],
    content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
  		colors: {
  			// Design-system colours (see globals.css)
  			surface: { DEFAULT: 'var(--ds-surface)', subtle: 'var(--ds-surface-subtle)', muted: 'var(--ds-surface-muted)' },
  			line: { DEFAULT: 'var(--ds-border)', strong: 'var(--ds-border-strong)' },
  			ink: { DEFAULT: 'var(--ds-ink)', muted: 'var(--ds-ink-muted)', subtle: 'var(--ds-ink-subtle)', 'on-dark-muted': 'var(--ds-ink-on-dark-muted)' },
  			brand: { DEFAULT: 'var(--ds-brand)', strong: 'var(--ds-brand-strong)', tint: 'var(--ds-brand-tint)', 'tint-border': 'var(--ds-brand-tint-border)', soft: 'var(--ds-brand-soft)' },
  			success: { DEFAULT: 'var(--ds-success)', solid: 'var(--ds-success-solid)', tint: 'var(--ds-success-tint)', surface: 'var(--ds-success-surface)', border: 'var(--ds-success-border)' },
  			danger: { DEFAULT: 'var(--ds-danger)', solid: 'var(--ds-danger-solid)', tint: 'var(--ds-danger-tint)' },
  			coffee: { DEFAULT: 'var(--ds-coffee)', surface: 'var(--ds-coffee-surface)', border: 'var(--ds-coffee-border)', ink: 'var(--ds-coffee-ink)' },
  			inverse: 'var(--ds-inverse-surface)',
  			'on-inverse': 'var(--ds-on-inverse)',
  			'on-brand': 'var(--ds-on-brand)',
  			'on-coffee': 'var(--ds-on-coffee)',
  			'on-artwork': 'var(--ds-on-artwork)',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			}
  		},
  		fontFamily: {
  			sans: ['var(--font-geist-sans)', 'Inter', 'system-ui', 'sans-serif'],
  			mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
  		},
  		boxShadow: {
  			lift: 'var(--ds-shadow-lift)',
  			float: 'var(--ds-shadow-float)',
  		},
  		maxWidth: {
  			page: '1240px',
  		},
  		borderRadius: {
  			'ds-sm': '10px',
  			'ds-md': '12px',
  			'ds-lg': '16px',
  			'ds-xl': '24px',
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
